export function openAdminPage(user) {
  return user.isAdmin ? { status: 200 } : { status: 403 };
}
