import DeleteRoleModal from "./DeleteRoleModal";

export default function DeletePermissionModal({ permissionName, ...rest }) {
  return <DeleteRoleModal title="Delete Permission" roleName={permissionName} {...rest} />;
}
