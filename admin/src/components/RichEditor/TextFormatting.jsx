import { isTextSelection, Mark, posToDOMRect } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { useEffect, useId, useRef } from 'react';

const sizes = [14, 16, 18, 20, 24, 28, 32, 36];
const sizePattern = /^(?:14|16|18|20|24|28|32|36)px$/;

export const FontSize = Mark.create({
  name: 'fontSize',
  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: (element) => element.style.fontSize,
        renderHTML: ({ size }) => sizePattern.test(size) ? { style: `font-size: ${size}` } : {},
      },
    };
  },
  parseHTML() {
    return [{ tag: 'span[style]', getAttrs: (element) => sizePattern.test(element.style.fontSize) ? null : false }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', HTMLAttributes, 0];
  },
});

const formats = [
  { label: 'H2', title: 'Tiêu đề H2', mark: 'heading', attrs: { level: 2 }, command: 'toggleHeading' },
  { label: 'H3', title: 'Tiêu đề H3', mark: 'heading', attrs: { level: 3 }, command: 'toggleHeading' },
  { label: 'B', title: 'In đậm', mark: 'bold', command: 'toggleBold' },
  { label: 'I', title: 'In nghiêng', mark: 'italic', command: 'toggleItalic' },
  { label: 'U', title: 'Gạch chân', mark: 'underline', command: 'toggleUnderline' },
  { label: 'S', title: 'Gạch ngang', mark: 'strike', command: 'toggleStrike' },
  { label: '• list', title: 'Danh sách dấu đầu dòng', mark: 'bulletList', command: 'toggleBulletList' },
  { label: '1. list', title: 'Danh sách đánh số', mark: 'orderedList', command: 'toggleOrderedList' },
  { label: 'quote', title: 'Trích dẫn', mark: 'blockquote', command: 'toggleBlockquote' },
  { label: 'code', title: 'Khối mã', mark: 'codeBlock', command: 'toggleCodeBlock' },
  ...[['←', 'Trái', 'left'], ['↔', 'Giữa', 'center'], ['→', 'Phải', 'right'], ['☷', 'Đều', 'justify']]
    .map(([label, title, alignment]) => ({ label, title: `Căn ${title.toLowerCase()}`, attrs: { textAlign: alignment }, command: 'setTextAlign', argument: alignment })),
];

const controlClass = 'min-h-8 rounded-md border border-white/15 px-2 py-1 text-xs text-white/80 hover:bg-primary/20 hover:text-white aria-pressed:bg-primary/30 aria-pressed:text-white';
const keepSelection = (event) => event.preventDefault();

export function TextFormattingControls({ editor, onLink, disabled }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      size: instance.getAttributes('fontSize').size || '',
      link: instance.isActive('link'),
      active: formats.map(({ mark, attrs }) => mark ? instance.isActive(mark, attrs) : instance.isActive(attrs)),
    }),
  });

  return (
    <>
      {formats.map(({ label, title, attrs, argument, command, mark }, index) => (
        <button
          key={title}
          type="button"
          title={title}
          aria-label={title}
          aria-pressed={state.active[index]}
          disabled={disabled}
          className={controlClass}
          onMouseDown={keepSelection}
          onClick={() => editor.chain().focus()[command](argument ?? (mark ? attrs : undefined)).run()}
        >
          {label}
        </button>
      ))}
      <select
        aria-label="Cỡ chữ"
        className={`${controlClass} bg-surface`}
        disabled={disabled}
        value={state.size}
        onChange={(event) => {
          const size = event.target.value;
          const chain = editor.chain().focus();
          if (size) chain.setMark('fontSize', { size }).run();
          else chain.unsetMark('fontSize').run();
        }}
      >
        <option value="">Cỡ chữ</option>
        {sizes.map((size) => <option key={size} value={`${size}px`}>{size} px</option>)}
      </select>
      <button type="button" aria-label="Chèn hoặc sửa liên kết" aria-pressed={state.link} disabled={disabled} className={controlClass} onMouseDown={keepSelection} onClick={onLink}>Link</button>
    </>
  );
}

export function SelectionFormatting({ editor, onLink }) {
  const pluginKey = useId();
  const menu = useRef(null);
  const frame = useRef(null);
  const listening = useRef(false);

  useEffect(() => {
    const reposition = () => {
      if (!listening.current || frame.current !== null) return;
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        if (listening.current && !editor.isDestroyed) {
          editor.view.dispatch(editor.state.tr.setMeta(pluginKey, 'updatePosition'));
        }
      });
    };

    document.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('scroll', reposition, true);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [editor, pluginKey]);

  return (
    <BubbleMenu
      ref={menu}
      editor={editor}
      pluginKey={pluginKey}
      appendTo={() => document.getElementById('admin-editor-overlays')}
      role="toolbar"
      aria-label="Định dạng đoạn đang chọn"
      className="z-[70] flex max-w-[min(27rem,calc(100vw-1rem))] flex-wrap gap-1 rounded-xl border border-white/15 bg-[#202024] p-2 shadow-xl"
      shouldShow={({ editor: instance, view, state, from, to }) => (
        instance.isEditable && isTextSelection(state.selection) && !state.selection.empty
        && Boolean(state.doc.textBetween(from, to).length)
        && (view.hasFocus() || menu.current?.contains(document.activeElement))
      )}
      getReferencedVirtualElement={() => ({
        contextElement: editor.view.dom,
        getBoundingClientRect: () => {
          const { from, to } = editor.state.selection;
          return posToDOMRect(editor.view, from, to);
        },
      })}
      options={{
        strategy: 'fixed',
        placement: 'top',
        offset: 8,
        flip: { padding: 8 },
        shift: { padding: 8 },
        hide: true,
        onShow: () => { listening.current = true; },
        onHide: () => { listening.current = false; },
      }}
    >
      <TextFormattingControls editor={editor} onLink={onLink} />
    </BubbleMenu>
  );
}
