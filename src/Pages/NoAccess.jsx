import DashboardLayout from "../Components/DashboardLayout";

// Shown when a person's role has no page they can open yet.
export default function NoAccess() {
  return (
    <DashboardLayout title="No Access">
      <div
        className="appCard"
        style={{ padding: "48px 24px", textAlign: "center", maxWidth: 560, margin: "40px auto" }}
      >
        <h2 style={{ margin: "0 0 8px" }}>No access yet</h2>
        <p style={{ margin: 0, color: "#6b6e7b" }}>
          Your role does not have permission to open any page. Please ask an
          Admin to give your role the permissions you need.
        </p>
      </div>
    </DashboardLayout>
  );
}
