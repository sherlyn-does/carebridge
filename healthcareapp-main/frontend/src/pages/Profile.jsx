
import { useState } from "react";
import {
  UserRound,
  HeartPulse,
  Phone,
  CalendarDays,
  Droplets,
  ShieldCheck,
  Settings,
  LogOut,
  Pencil,
  ChevronRight,
  Mail,
  AlertCircle
} from "lucide-react";
import "./Profile.css";

function Profile({ theme = "system", onThemeChange = () => {} }) {
  const [profile, setProfile] = useState({
    name: "Your Name",
    email: "you@example.com",
    age: "18",
    gender: "Not specified",
    bloodGroup: "Not specified",
    phone: "Add phone number",
    allergies: "None added",
    conditions: "None added",
    medications: "None added",
    emergencyName: "Add emergency contact",
    emergencyPhone: "Add contact number"
  });

  const [editing, setEditing] = useState(false);

  const updateField = (field, value) => {
    setProfile((previous) => ({
      ...previous,
      [field]: value
    }));
  };

  const fields = [
    { label: "Full name", key: "name" },
    { label: "Email", key: "email" },
    { label: "Age", key: "age" },
    { label: "Gender", key: "gender" },
    { label: "Blood group", key: "bloodGroup" },
    { label: "Phone number", key: "phone" },
    { label: "Allergies", key: "allergies" },
    { label: "Existing conditions", key: "conditions" },
    { label: "Current medications", key: "medications" },
    { label: "Emergency contact name", key: "emergencyName" },
    { label: "Emergency contact number", key: "emergencyPhone" }
  ];

  return (
    <div className="profile-page">
      <div className="profile-heading">
        <div>
          <span className="profile-eyebrow">CAREBRIDGE</span>
          <h1>Your Profile</h1>
          <p>Manage your personal and health information.</p>
        </div>

        <button
          className="edit-profile-btn"
          onClick={() => setEditing(!editing)}
        >
          <Pencil size={16} />
          {editing ? "Done" : "Edit"}
        </button>
      </div>

      <section className="profile-hero">
        <div className="profile-avatar">
          <UserRound size={38} />
        </div>

        <div className="profile-identity">
          <h2>{profile.name}</h2>
          <p><Mail size={14} /> {profile.email}</p>
          <span className="profile-status">
            <ShieldCheck size={13} /> Your health profile
          </span>
        </div>
      </section>

      {editing && (
        <section className="profile-card edit-card">
          <h3>Edit your information</h3>

          <div className="profile-form-grid">
            {fields.map((field) => (
              <label key={field.key} className="profile-field">
                <span>{field.label}</span>
                <input
                  value={profile[field.key]}
                  onChange={(e) =>
                    updateField(field.key, e.target.value)
                  }
                />
              </label>
            ))}
          </div>
        </section>
      )}

      <section className="profile-card">
        <div className="profile-section-title">
          <div className="section-icon"><UserRound size={19} /></div>
          <div>
            <h3>Personal Information</h3>
            <p>Your basic details</p>
          </div>
        </div>

        <div className="profile-info-grid">
          <Info label="Age" value={`${profile.age} years`} icon={<CalendarDays size={17} />} />
          <Info label="Gender" value={profile.gender} icon={<UserRound size={17} />} />
          <Info label="Blood group" value={profile.bloodGroup} icon={<Droplets size={17} />} />
          <Info label="Phone" value={profile.phone} icon={<Phone size={17} />} />
        </div>
      </section>

      <section className="profile-card">
        <div className="profile-section-title">
          <div className="section-icon health-icon"><HeartPulse size={19} /></div>
          <div>
            <h3>Medical Information</h3>
            <p>Important health details</p>
          </div>
        </div>

        <div className="medical-info">
          <Info label="Allergies" value={profile.allergies} />
          <Info label="Existing conditions" value={profile.conditions} />
          <Info label="Current medications" value={profile.medications} />
        </div>

        <p className="profile-note">
          <AlertCircle size={15} />
          Keep this information accurate. It is not a substitute for medical records.
        </p>
      </section>

      <section className="profile-card">
        <div className="profile-section-title">
          <div className="section-icon"><Phone size={19} /></div>
          <div>
            <h3>Emergency Contact</h3>
            <p>Someone to contact in an emergency</p>
          </div>
        </div>

        <div className="medical-info">
          <Info label="Contact name" value={profile.emergencyName} />
          <Info label="Phone number" value={profile.emergencyPhone} />
        </div>
      </section>

      <section className="profile-card profile-settings">
        <h3>Account Settings</h3>

        <button className="profile-setting-row">
          <Settings size={19} />
          <span>Settings</span>
          <ChevronRight size={18} />
        </button>

        <button className="profile-setting-row logout-row">
          <LogOut size={19} />
          <span>Log out</span>
          <ChevronRight size={18} />
        </button>
      </section>

      <section className="profile-card theme-card">
        <div className="profile-section-title">
          <div className="section-icon"><Settings size={19} /></div>
          <div><h3>Appearance</h3><p>Choose how CareBridge looks</p></div>
        </div>
        <div className="theme-options" role="group" aria-label="Theme preference">
          {[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
            { value: "system", label: "System" }
          ].map((option) => (
            <button key={option.value} type="button"
              className={theme === option.value ? "theme-option selected" : "theme-option"}
              onClick={() => onThemeChange(option.value)}>
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <p className="profile-footer">CareBridge · Your health, connected.</p>
    </div>
  );
}

function Info({ label, value, icon }) {
  return (
    <div className="profile-info-item">
      <div className="info-label">
        {icon}
        <span>{label}</span>
      </div>
      <strong>{value}</strong>
    </div>
  );
}

export default Profile;
