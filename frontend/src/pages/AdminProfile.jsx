import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FaArrowRight, FaBell, FaCheck, FaEdit, FaEnvelope, FaGlobe, FaLock, FaMapMarkerAlt, FaSignOutAlt, FaShieldAlt, FaUserShield } from "react-icons/fa";
import toast from "react-hot-toast";
import Loader from "../components/Loader";
import client from "../api/client";
const formatDate = value => value ? new Intl.DateTimeFormat(undefined, {
  day: "2-digit",
  month: "long",
  year: "numeric"
}).format(new Date(value)) : "Not available";
const primaryButton = "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-gold bg-[linear-gradient(110deg,#75143d,#a72d5e)] px-5 text-sm font-semibold text-white shadow-[0_7px_18px_rgba(121,22,64,.18)] transition hover:-translate-y-0.5 hover:border-gold hover:shadow-[0_10px_22px_rgba(205,157,47,.32)]";
const secondaryButton = "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border-2 border-maroon bg-white/55 px-5 text-sm font-semibold text-maroon transition hover:-translate-y-0.5 hover:border-gold hover:bg-[#fff5e9]";
function DetailRow({
  icon: Icon,
  label,
  value
}) {
  return <div className="flex items-start gap-3 border-b border-maroon/10 py-3.5 last:border-0"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/60 bg-[#fff4e7] text-maroon"><Icon /></span><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-[.13em] text-text-soft">{label}</p><p className="mt-0.5 break-words text-sm font-medium text-text-dark">{value || "Not provided"}</p></div></div>;
}
export default function AdminProfile() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const initialUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("wishgenie_user") || "null");
    } catch {
      return null;
    }
  }, []);
  const [admin, setAdmin] = useState(initialUser);
  const [editing, setEditing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState("profile");
  const [saving, setSaving] = useState(false);
  const [showLoader, setShowLoader] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    country: "",
    city: "",
    profileImage: ""
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  useEffect(() => {
    const loadAdmin = async () => {
      try {
        const response = await client.get("/auth/me");
        const next = {
          ...response.data,
          isLoggedIn: true
        };
        setAdmin(next);
        localStorage.setItem("wishgenie_user", JSON.stringify(next));
      } catch {}
    };
    if (initialUser?.isLoggedIn) loadAdmin();
  }, [initialUser]);
  useEffect(() => {
    if (admin) setProfileForm({
      name: admin.name || "",
      country: admin.location?.country || "",
      city: admin.location?.city || "",
      profileImage: admin.profileImage || ""
    });
  }, [admin]);
  if (!initialUser?.isLoggedIn || initialUser.role !== "admin") return <Navigate to="/login" replace />;
  const logout = async () => {
    try {
      await client.post("/auth/logout");
    } catch {} finally {
      localStorage.removeItem("wishgenie_access_token");
      localStorage.removeItem("wishgenie_refresh_token");
      localStorage.removeItem("wishgenie_user");
      navigate("/login", {
        replace: true
      });
    }
  };
  const openDashboard = () => {
    setShowLoader(true);
    window.setTimeout(() => navigate("/admin/dashboard"), 900);
  };
  const saveProfile = async event => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await client.patch("/auth/me", {
        name: profileForm.name,
        profileImage: profileForm.profileImage,
        location: {
          country: profileForm.country,
          city: profileForm.city
        }
      });
      const next = {
        ...response.data,
        isLoggedIn: true
      };
      setAdmin(next);
      localStorage.setItem("wishgenie_user", JSON.stringify(next));
      setEditing(false);
      toast.success("Profile updated successfully");
    } catch (error) {
      toast.error(error.message || "Could not update your profile");
    } finally {
      setSaving(false);
    }
  };
  const changePassword = async event => {
    event.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return toast.error("New passwords do not match");
    if (passwordForm.newPassword.length < 6) return toast.error("New password must contain at least 6 characters");
    setSaving(true);
    try {
      await client.patch("/auth/me/password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });
      toast.success("Password updated successfully");
    } catch (error) {
      toast.error(error.message || "Could not update password");
    } finally {
      setSaving(false);
    }
  };
  const cardMotion = reduceMotion ? {} : {
    initial: {
      opacity: 0,
      y: 16
    },
    whileInView: {
      opacity: 1,
      y: 0
    },
    viewport: {
      once: true
    },
    transition: {
      duration: .42
    }
  };
  const avatar = admin?.profileImage;
  return <div className="min-h-screen bg-[#fffaf8] pb-14 pt-28 text-text-dark"><div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_16%_13%,rgba(246,214,221,.6),transparent_26%),radial-gradient(circle_at_83%_20%,rgba(222,180,66,.14),transparent_23%),linear-gradient(135deg,#fffaf8,#fff4f2)]" />
    <main className="mx-auto w-full max-w-6xl px-5 md:px-7"><motion.section {...cardMotion} className="relative overflow-hidden rounded-t-[2.5rem] rounded-br-[2.5rem] border border-gold/65 bg-white/75 p-6 shadow-[0_18px_45px_rgba(121,22,64,.1)] backdrop-blur-xl md:p-8"><div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold/10 blur-3xl" /><span className="absolute right-10 top-7 text-gold/70">&#10024;</span><span className="absolute bottom-8 right-24 text-maroon/30">&#10022;</span><div className="relative flex flex-col items-center gap-5 text-center md:flex-row md:text-left"><motion.div animate={reduceMotion ? {} : {
            boxShadow: ["0 0 12px rgba(218,172,55,.35)", "0 0 28px rgba(218,172,55,.7)", "0 0 12px rgba(218,172,55,.35)"]
          }} transition={{
            duration: 3.2,
            repeat: Infinity
          }} className="grid h-20 w-20 shrink-0 place-items-center rounded-full border-2 border-gold bg-maroon/90 p-2"><img src="/logo.1.png" alt="WishGenie" className="h-full w-full rounded-full object-contain" /></motion.div><div className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-gold bg-[#f8e8e2] shadow-[0_0_0_6px_rgba(212,175,55,.1)]">{avatar ? <img src={avatar} alt={admin.name} className="h-full w-full object-cover" /> : <FaUserShield className="text-4xl text-maroon" />}</div><div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-[.16em] text-maroon">Admin Profile</p><h1 className="mt-1 font-berkshire text-3xl md:text-4xl">{admin.name}</h1><div className="mt-2 flex flex-wrap justify-center gap-2 text-xs md:justify-start"><span className="rounded-full border border-gold bg-gold/10 px-3 py-1 font-semibold text-maroon">Administrator</span><span className="rounded-full border border-[#8baa83] bg-[#eff8ee] px-3 py-1 font-semibold text-[#39724b]">{admin.isActive === false ? "Inactive" : "Active account"}</span></div><p className="mt-3 flex items-center justify-center gap-2 break-all text-sm text-text-soft md:justify-start"><FaEnvelope className="text-gold" />{admin.email}</p></div></div><div className="relative mt-6 border-t border-maroon/10 pt-5"><p className="max-w-2xl text-sm text-text-soft">Manage your WishGenie account, security, and dashboard access.</p><div className="mt-4 flex flex-col gap-3 sm:flex-row"><button onClick={openDashboard} className={primaryButton}><FaArrowRight />Go to Admin Dashboard</button><button onClick={() => setSettingsOpen("profile")} className={secondaryButton}><FaEdit />Settings</button><button onClick={logout} className={`${secondaryButton} border-[#9e294d] text-[#8f183f]`}><FaSignOutAlt />Logout</button></div></div></motion.section>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_.95fr]"><motion.section {...cardMotion} className="rounded-2xl border border-gold/45 bg-white/75 p-6 shadow-[0_14px_32px_rgba(121,22,64,.08)] backdrop-blur-xl"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-maroon">Account</p><h2 className="font-berkshire text-2xl">Profile Information</h2></div><button onClick={() => {
              setEditing(value => !value);
              setSettingsOpen("profile");
            }} className={secondaryButton}><FaEdit />{editing ? "Cancel" : "Edit Profile"}</button></div>{editing ? <form onSubmit={saveProfile} className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Full name<input required value={profileForm.name} onChange={event => setProfileForm({
                ...profileForm,
                name: event.target.value
              })} className="mt-1.5 w-full rounded-xl border border-maroon/25 bg-white px-3 py-2.5 font-normal outline-none focus:border-gold" /></label><label className="text-sm font-semibold">Profile image URL<input value={profileForm.profileImage} onChange={event => setProfileForm({
                ...profileForm,
                profileImage: event.target.value
              })} className="mt-1.5 w-full rounded-xl border border-maroon/25 bg-white px-3 py-2.5 font-normal outline-none focus:border-gold" /></label><label className="text-sm font-semibold">Country<input value={profileForm.country} onChange={event => setProfileForm({
                ...profileForm,
                country: event.target.value
              })} className="mt-1.5 w-full rounded-xl border border-maroon/25 bg-white px-3 py-2.5 font-normal outline-none focus:border-gold" /></label><label className="text-sm font-semibold">City<input value={profileForm.city} onChange={event => setProfileForm({
                ...profileForm,
                city: event.target.value
              })} className="mt-1.5 w-full rounded-xl border border-maroon/25 bg-white px-3 py-2.5 font-normal outline-none focus:border-gold" /></label><div className="sm:col-span-2"><button disabled={saving} className={primaryButton}>{saving ? "Saving..." : "Save Profile"}</button></div></form> : <div className="mt-4"><DetailRow icon={FaUserShield} label="Full name" value={admin.name} /><DetailRow icon={FaEnvelope} label="Email" value={admin.email} /><DetailRow icon={FaUserShield} label="Role" value={admin.role === "admin" ? "Administrator" : admin.role} /><DetailRow icon={FaMapMarkerAlt} label="Country" value={admin.location?.country} /><DetailRow icon={FaMapMarkerAlt} label="City" value={admin.location?.city} /><DetailRow icon={FaGlobe} label="Preferred language" value="Not available" /><DetailRow icon={FaCheck} label="Account status" value={admin.isActive === false ? "Inactive" : "Active"} /><DetailRow icon={FaBell} label="Last login" value={formatDate(admin.lastLoginAt)} /><DetailRow icon={FaCheck} label="Member since" value={formatDate(admin.createdAt)} /></div>}</motion.section>
        <motion.section {...cardMotion} transition={{
          duration: .42,
          delay: .08
        }} className="rounded-2xl border border-gold/45 bg-white/75 p-6 shadow-[0_14px_32px_rgba(121,22,64,.08)] backdrop-blur-xl"><p className="text-xs font-semibold uppercase tracking-[.15em] text-maroon">Controls</p><h2 className="font-berkshire text-2xl">Settings & Security</h2><div className="mt-5 space-y-3"><SettingsPanel title="Edit Profile" icon={FaEdit} open={settingsOpen === "profile"} onClick={() => setSettingsOpen(settingsOpen === "profile" ? "" : "profile")}><p className="text-sm text-text-soft">Update your name, location, and profile image from the profile information card.</p></SettingsPanel><SettingsPanel title="Change Password" icon={FaLock} open={settingsOpen === "password"} onClick={() => setSettingsOpen(settingsOpen === "password" ? "" : "password")}><form onSubmit={changePassword} className="space-y-3"><input required type="password" value={passwordForm.currentPassword} onChange={event => setPasswordForm({
                  ...passwordForm,
                  currentPassword: event.target.value
                })} placeholder="Current password" className="w-full rounded-xl border border-maroon/25 bg-white px-3 py-2.5 text-sm outline-none focus:border-gold" /><input required minLength="6" type="password" value={passwordForm.newPassword} onChange={event => setPasswordForm({
                  ...passwordForm,
                  newPassword: event.target.value
                })} placeholder="New password (at least 6 characters)" className="w-full rounded-xl border border-maroon/25 bg-white px-3 py-2.5 text-sm outline-none focus:border-gold" /><input required type="password" value={passwordForm.confirmPassword} onChange={event => setPasswordForm({
                  ...passwordForm,
                  confirmPassword: event.target.value
                })} placeholder="Confirm new password" className="w-full rounded-xl border border-maroon/25 bg-white px-3 py-2.5 text-sm outline-none focus:border-gold" /><button disabled={saving} className={primaryButton}><FaLock />{saving ? "Updating..." : "Update Password"}</button></form></SettingsPanel><SettingsPanel title="Notification Preferences" icon={FaBell} open={settingsOpen === "notifications"} onClick={() => setSettingsOpen(settingsOpen === "notifications" ? "" : "notifications")}><p className="text-sm leading-6 text-text-soft">Booking, order, review, contact-message, and security alerts are shown in the Admin Dashboard notification centre. Preference controls are not displayed because the current backend does not persist notification settings.</p></SettingsPanel><SettingsPanel title="Security Settings" icon={FaShieldAlt} open={settingsOpen === "security"} onClick={() => setSettingsOpen(settingsOpen === "security" ? "" : "security")}><div className="space-y-2 text-sm text-text-soft"><p><b className="text-text-dark">Session status:</b> Active</p><p><b className="text-text-dark">Last login:</b> {formatDate(admin.lastLoginAt)}</p><p><b className="text-text-dark">Password changed:</b> Not available</p><p><b className="text-text-dark">Account status:</b> {admin.isActive === false ? "Inactive" : "Active"}</p><button onClick={logout} className={`${secondaryButton} mt-2`}><FaSignOutAlt />Logout securely</button></div></SettingsPanel></div></motion.section></div>
    </main><AnimatePresence>{showLoader && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-[100]"> <Loader /> </motion.div>}</AnimatePresence></div>;
}
function SettingsPanel({
  title,
  icon: Icon,
  open,
  onClick,
  children
}) {
  return <section className="overflow-hidden rounded-xl border border-maroon/15 bg-[#fffaf8]/70"><button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#fff0e9] text-maroon"><Icon /></span><span className="flex-1 font-semibold">{title}</span><span className="text-gold">{open ? "-" : "+"}</span></button><AnimatePresence>{open && <motion.div initial={{
        height: 0,
        opacity: 0
      }} animate={{
        height: "auto",
        opacity: 1
      }} exit={{
        height: 0,
        opacity: 0
      }} className="overflow-hidden"><div className="border-t border-maroon/10 px-4 pb-4 pt-3">{children}</div></motion.div>}</AnimatePresence></section>;
}
