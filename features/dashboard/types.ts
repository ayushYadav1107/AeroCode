export interface Project {
  id: string
  title: string
  description: string | null
  template: string
  createdAt: Date
  updatedAt: Date
  Starmark: { isMarked: boolean }[]
}
