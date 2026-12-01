"use client";

import { useEffect, useMemo } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, Underline, Strikethrough, Undo2, Redo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { templateDocument, type RichDocument } from "./schemas";
import "./editor.css";

// Guide marks drawn over the text (not part of the document): page starts and paragraphs used elsewhere.
export type EditorGuide = { paragraph: number; offset?: number; label: string };
const guideKey = new PluginKey<DecorationSet>("guides");
const Guides = Extension.create({
  name: "guides",
  addProseMirrorPlugins: () => [new Plugin<DecorationSet>({
    key: guideKey,
    state: { init: () => DecorationSet.empty, apply: (tr, set) => tr.getMeta(guideKey) ?? set.map(tr.mapping, tr.doc) },
    props: { decorations: state => guideKey.getState(state) },
  })],
});

// Some apps mark bold with <style> classes, which the editor ignores; inline it so bold survives paste.
function inlineClassBold(html: string) {
  const page = new DOMParser().parseFromString(html, "text/html");
  const css = Array.from(page.querySelectorAll("style"), style => style.textContent ?? "").join("\n");
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    if (!/font-weight\s*:\s*(bold|[6-9]00)/i.test(body)) continue;
    for (const selector of selectors.split(",")) {
      try { page.querySelectorAll<HTMLElement>(selector.trim()).forEach(element => { element.style.fontWeight = "700"; }); } catch { /* Skip selectors the browser cannot parse. */ }
    }
  }
  return page.body.innerHTML;
}

export function RichTextEditor({ value, onChange, onBlur, id, invalid, guides }: {
  value: RichDocument; onChange: (value: RichDocument) => void; onBlur: () => void; id: string; invalid?: boolean; guides?: EditorGuide[];
}) {
  const content = useMemo(() => templateDocument(value), [value]);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: false, blockquote: false, bulletList: false, orderedList: false, listItem: false, listKeymap: false, code: false, codeBlock: false, horizontalRule: false, link: false }), Guides],
    content,
    editorProps: { attributes: { id, role: "textbox", "aria-label": "정리 내용", "aria-multiline": "true", "aria-placeholder": "설교 정리 내용을 입력하거나 붙여넣어 주세요", "aria-invalid": String(!!invalid), class: "rich-editor-content" }, transformPastedHTML: inlineClassBold },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as RichDocument),
    onBlur,
  });
  const state = useEditorState({ editor, selector: ({ editor }) => editor ? {
    bold: editor.isActive("bold"), italic: editor.isActive("italic"), underline: editor.isActive("underline"), strike: editor.isActive("strike"),
    undo: editor.can().undo(), redo: editor.can().redo(),
  } : null });
  useEffect(() => {
    if (!editor || !guides) return;
    const { doc } = editor.state;
    const decorations = (guides ?? []).flatMap(({ paragraph, offset, label }) => {
      if (paragraph >= doc.childCount) return [];
      let start = 0;
      for (let index = 0; index < paragraph; index++) start += doc.child(index).nodeSize;
      const node = doc.child(paragraph);
      if (offset === undefined) return [Decoration.node(start, start + node.nodeSize, { class: "rich-editor-excluded", "data-label": label })];
      // Offsets count code points; editor positions count UTF-16 units (a hard break is one "\n").
      const text = node.textBetween(0, node.content.size, "\n", "\n");
      const at = start + 1 + Array.from(text).slice(0, offset).join("").length;
      const line = () => {
        const element = document.createElement("span");
        element.className = "rich-editor-page-break";
        element.contentEditable = "false";
        element.dataset.label = label;
        return element;
      };
      return [Decoration.widget(at, line, { side: -1, key: `${label}-${at}` })];
    });
    editor.view.dispatch(editor.state.tr.setMeta(guideKey, DecorationSet.create(doc, decorations)).setMeta("addToHistory", false));
  }, [editor, guides]);
  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(content)) editor.commands.setContent(content, { emitUpdate: false });
  }, [editor, content]);

  return <div className="rich-editor overflow-hidden rounded-2xl border bg-muted text-foreground" data-empty={content.content.every(paragraph => !paragraph.content?.length)} data-invalid={invalid || undefined}>
    <div className="flex flex-wrap items-center gap-1 border-b bg-card p-2" role="toolbar" aria-label="정리 내용 서식">
      {([{ mark: "bold", label: "굵게", Icon: Bold, action: () => editor?.chain().focus().toggleBold().run() },
        { mark: "italic", label: "기울임", Icon: Italic, action: () => editor?.chain().focus().toggleItalic().run() },
        { mark: "underline", label: "밑줄", Icon: Underline, action: () => editor?.chain().focus().toggleUnderline().run() },
        { mark: "strike", label: "취소선", Icon: Strikethrough, action: () => editor?.chain().focus().toggleStrike().run() }] as const).map(({ mark, label, Icon, action }) => <Button key={mark} type="button" variant={state?.[mark] ? "secondary" : "ghost"} size="icon-sm" aria-label={label} aria-pressed={!!state?.[mark]} disabled={!editor} onMouseDown={e => e.preventDefault()} onClick={action}><Icon className="size-4" /></Button>)}
      <span className="ml-auto flex gap-1">
        <Button type="button" variant="ghost" size="icon-sm" aria-label="실행 취소" title="실행 취소 (Ctrl/⌘+Z)" disabled={!state?.undo} onMouseDown={e => e.preventDefault()} onClick={() => editor?.chain().focus().undo().run()}><Undo2 className="size-4" /></Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="다시 실행" title="다시 실행 (Ctrl/⌘+Shift+Z)" disabled={!state?.redo} onMouseDown={e => e.preventDefault()} onClick={() => editor?.chain().focus().redo().run()}><Redo2 className="size-4" /></Button>
      </span>
    </div>
    <EditorContent editor={editor} />
  </div>;
}
