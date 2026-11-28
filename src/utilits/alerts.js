import Swal from "sweetalert2";
import "../assets/CSS/Swal.css";

// Names are typed by people, so they are escaped before going into the pop-up
const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);

/**
 * Success pop-up, e.g. showSuccessDialog("admin", "updated successfully.")
 * shows "admin updated successfully." with an "Ok, got it!" button.
 */
export const showSuccessDialog = (name, text) =>
  Swal.fire({
    icon: "success",
    html: `<b>${escapeHtml(name)}</b> ${escapeHtml(text)}`,
    confirmButtonText: "Ok, got it!",
    buttonsStyling: false,
    customClass: {
      popup: "appSwal__popup",
      htmlContainer: "appSwal__text",
      confirmButton: "appSwal__confirm",
    },
  });
