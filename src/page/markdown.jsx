// Shows the Markdown that people usually write in a README. It never creates links or HTML from it, so a
// template from somebody else can not do anything here.
const inline = (text) =>
  text
    .split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|!?\[[^\]]*\]\([^)]*\))/)
    .filter(Boolean)
    .map((part, index) => {
      const link = part.match(/^!?\[([^\]]*)\]\([^)]*\)$/);
      if (link) return <u key={index}>{link[1] || 'picture'}</u>;
      if (/^`.+`$/.test(part)) return <code key={index}>{part.slice(1, -1)}</code>;
      if (/^\*\*.+\*\*$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
      if (/^(?:\*.+\*|_.+_)$/.test(part)) return <em key={index}>{part.slice(1, -1)}</em>;
      return part;
    });

const bullet = /^\s*[-*+]\s+/;
const numbered = /^\s*\d+[.)]\s+/;

export function Markdown({ text }) {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((part, index) => {
      const lines = part.split('\n');
      const mark = [bullet, numbered].find((mark) => lines.every((line) => mark.test(line)));
      if (mark) {
        const List = mark === bullet ? 'ul' : 'ol';
        return (
          <List key={index}>
            {lines.map((line, number) => (
              <li key={number}>{inline(line.replace(mark, ''))}</li>
            ))}
          </List>
        );
      }
      const heading = lines.length === 1 && part.match(/^(#{1,6})\s+(.+)/);
      if (heading)
        return (
          <p key={index} className="readme-heading" data-level={Math.min(3, heading[1].length)}>
            {inline(heading[2])}
          </p>
        );
      return <p key={index}>{inline(part)}</p>;
    });
}
