export type NavItem = {
  label: string
  path: string
}

export type NavGroup = {
  id: string
  label: string
  items: NavItem[]
}