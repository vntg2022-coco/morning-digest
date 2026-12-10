// Who may open the admin pages (/admin/*): emails listed in ADMIN_EMAILS,
// comma separated. Nobody is an admin when it is unset.

export function isAdmin(user) {
  const list = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean)
  return Boolean(user?.email) && list.includes(user.email.toLowerCase())
}
