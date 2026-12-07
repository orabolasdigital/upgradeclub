import React, { useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Youtube from "@tiptap/extension-youtube";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";

interface CustomWysiwygProps {
  value: string;
  onChange: (value: string) => void;
  minHeight?: string;
  onEditorReady?: (editor: any) => void;
}

const MenuBar = ({ editor }: { editor: any }) => {
  if (!editor) {
    return null;
  }

  const setLink = () => {
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("URL do Link", previousUrl);
    if (url === null) {
      return;
    }
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const btnClass =
    "px-2 py-1 bg-[#1a1a1a] border border-white/20 hover:bg-[#d10a0a] transition-colors rounded text-sm text-white font-oswald";
  const activeClass =
    "px-2 py-1 bg-[#d10a0a] border border-[#d10a0a] rounded text-sm text-white font-oswald";

  const standardColors = ["#ffffff", "#d10a0a", "#9ca3af", "#000000"];
  const standardFonts = [
    { name: "Barlow", value: "Barlow, sans-serif" },
    { name: "Oswald", value: "Oswald, sans-serif" },
    { name: "Alfa", value: "'Alfa Slab One', cursive" },
  ];

  return (
    <div className="flex flex-wrap gap-2 p-2 border-b border-white/20 bg-[#111] items-center">
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={editor.isActive("bold") ? activeClass : btnClass}
      >
        <b>B</b>
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={editor.isActive("italic") ? activeClass : btnClass}
      >
        <i>I</i>
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        className={editor.isActive("underline") ? activeClass : btnClass}
      >
        <u>U</u>
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleStrike().run()}
        className={editor.isActive("strike") ? activeClass : btnClass}
      >
        <s>S</s>
      </button>
      <div className="w-px h-6 bg-white/20 mx-1"></div>
      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
        className={
          editor.isActive({ textAlign: "left" }) ? activeClass : btnClass
        }
      >
        <i className="ph ph-text-align-left"></i>
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
        className={
          editor.isActive({ textAlign: "center" }) ? activeClass : btnClass
        }
      >
        <i className="ph ph-text-align-center"></i>
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
        className={
          editor.isActive({ textAlign: "right" }) ? activeClass : btnClass
        }
      >
        <i className="ph ph-text-align-right"></i>
      </button>
      <div className="w-px h-6 bg-white/20 mx-1"></div>
      <button
        type="button"
        onClick={setLink}
        className={editor.isActive("link") ? activeClass : btnClass}
        title="Link"
      >
        <i className="ph ph-link"></i>
      </button>
      <div className="w-px h-6 bg-white/20 mx-1"></div>
      <select
        onChange={(e) =>
          editor.chain().focus().setFontFamily(e.target.value).run()
        }
        className="bg-[#1a1a1a] border border-white/20 text-white text-sm font-oswald p-1 rounded outline-none cursor-pointer"
        value={editor.getAttributes("textStyle").fontFamily || ""}
      >
        <option value="">Fonte Padrão</option>
        {standardFonts.map((f) => (
          <option key={f.name} value={f.value}>
            {f.name}
          </option>
        ))}
      </select>
      <div className="w-px h-6 bg-white/20 mx-1"></div>
      <div className="flex items-center gap-1">
        {standardColors.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => editor.chain().focus().setColor(color).run()}
            className={`w-6 h-6 rounded border ${
              editor.getAttributes("textStyle").color === color
                ? "border-white scale-110"
                : "border-white/20"
            }`}
            style={{ backgroundColor: color }}
            title={`Cor ${color}`}
          />
        ))}
      </div>
    </div>
  );
};

export function CustomWysiwyg({
  value,
  onChange,
  minHeight = "300px",
  onEditorReady,
}: CustomWysiwygProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      FontFamily,
      Image,
      Link.configure({
        openOnClick: false,
      }),
      Youtube.configure({
        controls: true,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: `prose prose-invert max-w-none focus:outline-none p-4`,
        style: `min-height: ${minHeight};`,
      },
    },
  });

  React.useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  return (
    <div className="w-full text-white font-barlow relative bg-[#050505] border border-white/20 flex flex-col">
      <MenuBar editor={editor} />
      <div className="flex-grow overflow-y-auto">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
