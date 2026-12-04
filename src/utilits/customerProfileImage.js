export const resolveCustomerProfileImageUrl = (imageUrl) => {
  if (typeof imageUrl !== "string" || !imageUrl.trim()) return "";

  const value = imageUrl.trim();
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value)) return value;

  const apiOrigin = new URL(import.meta.env.VITE_API_BASE_URL || "/", window.location.origin).origin;
  return new URL(value.replace(/^\/+/, ""), `${apiOrigin}/`).href;
};
