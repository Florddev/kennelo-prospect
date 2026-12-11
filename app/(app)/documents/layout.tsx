import { EditorDndProvider } from "@/components/documents/editor/dnd-provider"

export default function DocumentsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <EditorDndProvider>{children}</EditorDndProvider>
}
