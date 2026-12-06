import { splitBilingual } from '@/lib/text';

interface BiTextProps {
  text?: string | null;
  /** Element for the wrapper, e.g. 'h1', 'h3', 'p', 'span' */
  as?: keyof JSX.IntrinsicElements;
  className?: string;
  /** Classes for Latin text (default font is set by the caller's className) */
  latinClassName?: string;
  /** Classes for the Arabic text */
  arabicClassName?: string;
  /** Put Arabic and Latin on separate lines when both are present */
  stacked?: boolean;
}

/**
 * Renders text that may be Arabic, English or both with the right font and direction:
 * Arabic gets the Amiri font, right-to-left layout and lang="ar".
 */
export default function BiText({
  text, as: Tag = 'span', className = '', latinClassName = '', arabicClassName = '', stacked = true,
}: BiTextProps) {
  const { latin, arabic } = splitBilingual(text);
  const ar = `font-arabic leading-relaxed ${arabicClassName}`;

  if (!arabic) return <Tag className={`${className} ${latinClassName}`}>{latin}</Tag>;
  if (!latin) {
    return <Tag className={`${className} ${ar}`} dir="rtl" lang="ar">{arabic}</Tag>;
  }
  return (
    <Tag className={className}>
      <span className={`${latinClassName} ${stacked ? 'block' : ''}`}>{latin}</span>
      {!stacked && ' '}
      <span className={`${ar} ${stacked ? 'block' : ''}`} dir="rtl" lang="ar">{arabic}</span>
    </Tag>
  );
}
