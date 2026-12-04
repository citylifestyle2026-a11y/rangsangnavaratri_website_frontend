import { useState } from "react";
import { useDispatch } from "react-redux";
import { FaTimes } from "react-icons/fa";
import customerApi from "../api/customerApi";
import { setCustomerProfile } from "../redux/customerAuth/customerAuthSlice";
import { showSuccess } from "../utilits/toast";

export default function CustomerProfileModal({ customer, onClose }) {
  const dispatch = useDispatch();
  const [name, setName] = useState(customer?.name || "");
  const [email, setEmail] = useState(customer?.email || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await customerApi.put("/customer/me", { name: name.trim(), email: email.trim() });
      dispatch(setCustomerProfile(data.customer));
      showSuccess("Profile updated");
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="Staffoverlay customerModalOverlay" role="presentation" onMouseDown={onClose}>
      <div className="createStaffModal customerModal" role="dialog" aria-modal="true" aria-label="Edit profile" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modalHeader"><h2 className="modalTitle">Edit Profile</h2><button type="button" className="closeIconButton" onClick={onClose} aria-label="Close"><FaTimes /></button></div>
        <form className="signupCard customerProfileForm" onSubmit={submit}>
          {error && <p className="signupServerError" role="alert">{error}</p>}
          <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>Email (optional)<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <button className="signupSubmit" type="submit" disabled={loading}>{loading ? "Saving..." : "Save"}</button>
        </form>
      </div>
    </div>
  );
}
