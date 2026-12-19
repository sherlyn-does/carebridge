
import os
import zipfile
import csv
import xml.etree.ElementTree as ET
from html import unescape
from html.parser import HTMLParser


# Project paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)

ZIP_PATH = os.path.join(
    PROJECT_DIR,
    "datasets",
    "raw",
    "mplus_topics_compressed_2026-12-11.zip"
)

OUTPUT_DIR = os.path.join(
    PROJECT_DIR,
    "datasets",
    "processed"
)

OUTPUT_FILE = os.path.join(
    OUTPUT_DIR,
    "medical_knowledge.csv"
)


class HTMLTextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text_parts = []

    def handle_data(self, data):
        self.text_parts.append(data)

    def get_text(self):
        return " ".join(self.text_parts)


def clean_html(raw_html):
    if not raw_html:
        return ""

    parser = HTMLTextExtractor()
    parser.feed(unescape(raw_html))
    return " ".join(parser.get_text().split())


def process_medlineplus():

    if not os.path.exists(ZIP_PATH):
        raise FileNotFoundError(
            f"ZIP file not found: {ZIP_PATH}"
        )

    os.makedirs(OUTPUT_DIR, exist_ok=True)

    print("Extracting MedlinePlus XML...")

    with zipfile.ZipFile(ZIP_PATH, "r") as archive:

        xml_files = [
            name for name in archive.namelist()
            if name.endswith(".xml")
        ]

        if not xml_files:
            raise ValueError("No XML file found in ZIP.")

        with archive.open(xml_files[0]) as xml_file:

            print("Reading health topics...")

            tree = ET.parse(xml_file)
            root = tree.getroot()

    records = []

    for topic in root.findall("health-topic"):

        language = topic.get("language", "")

        if language.lower() != "english":
            continue

        title = topic.get("title", "")
        source_url = topic.get("url", "")
        description = topic.get("meta-desc", "")

        summary_element = topic.find("full-summary")

        summary = ""

        if summary_element is not None:
            summary = clean_html(
                "".join(summary_element.itertext())
            )

        aliases = [
            item.text.strip()
            for item in topic.findall("also-called")
            if item.text and item.text.strip()
        ]

        records.append({
            "title": title,
            "description": description,
            "summary": summary,
            "aliases": " | ".join(aliases),
            "source": "MedlinePlus, National Library of Medicine",
            "source_url": source_url,
            "language": language
        })

    fieldnames = [
        "title",
        "description",
        "summary",
        "aliases",
        "source",
        "source_url",
        "language"
    ]

    with open(
        OUTPUT_FILE,
        "w",
        newline="",
        encoding="utf-8-sig"
    ) as csv_file:

        writer = csv.DictWriter(
            csv_file,
            fieldnames=fieldnames
        )

        writer.writeheader()
        writer.writerows(records)

    print("\nProcessing completed!")
    print(f"Total English topics: {len(records)}")
    print(f"CSV saved at: {OUTPUT_FILE}")


if __name__ == "__main__":
    process_medlineplus()
