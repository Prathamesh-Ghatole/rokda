// Hand-drawn art kept as SVG markup. These are constants, never user input.
import { tagIndex } from "@/lib/copy";

const TAGS = [
  "<path d=\"M5.5 9.5h17L20.5 25h-13z\"/><path class=\"s\" d=\"M7.3 14.5h13.4l-1.2 9.5H8.5z\"/><path d=\"M10.8 6.5c-1.6-1.6 1.6-3 0-4.5M17 6.5c-1.6-1.6 1.6-3 0-4.5\"/>",
  "<path d=\"M3.5 12h21l-2.5 12H6z\"/><path d=\"M8 12c0-10 12-10 12 0\"/><path d=\"M10.5 16v4M14 16v4M17.5 16v4\"/>",
  "<path d=\"M3.5 20V13c0-5 3-7.5 8-7.5h5c3.5 0 5 3 6 7l2 1.5v6h-2.5M8.5 20h9\"/><path d=\"M4 13h19M13 6v7\"/><circle class=\"s\" cx=\"6.5\" cy=\"21\" r=\"3\"/><circle class=\"s\" cx=\"20\" cy=\"21\" r=\"3\"/>",
  "<path d=\"M10 4 3 8l2.5 5.5L8 12.5V24h12V12.5l2.5 1L25 8l-7-4c-1 3.5-7 3.5-8 0z\"/>",
  "<path d=\"M6 3.5h16V25l-2.7-2-2.6 2-2.7-2-2.7 2-2.6-2L6 25z\"/><path class=\"s\" d=\"M15.5 6.5 10 14h3.5l-1 5.5 5.5-7.5h-3.5z\"/>",
  "<rect x=\"3.5\" y=\"8\" width=\"21\" height=\"16\" rx=\"3\"/><path d=\"M10 8V4.5h8V8\"/><path class=\"s\" d=\"M12.5 11.5h3v3h3v3h-3v3h-3v-3h-3v-3h3z\"/>",
  "<path d=\"M3.5 12h21v12h-21z\"/><path d=\"m3.8 11.5-.8-4L23 3.5l.8 4z\"/><path d=\"m8.5 6.5 3 3.5M15 5l3 3.5\"/><path class=\"s\" d=\"m12 14.8 5.5 3.2-5.5 3.2z\"/>",
  "<path d=\"M5.5 3h4v5.5c2 1 2.5 2.5 2.5 4.5v12H3V13c0-2 .5-3.5 2.5-4.5z\"/><path class=\"s\" d=\"M3 15h9v5H3z\"/><path d=\"M15.5 21.5H25V25h-9.5zM22 21.5V25M23.5 17.5c1.5-2.5-2.5-3-1-6\"/>",
  "<path d=\"M6 13V9.5C6 7.5 7.5 6 9.5 6h9C20.5 6 22 7.5 22 9.5V13\"/><path d=\"M6 17.5V15a2.5 2.5 0 0 0-3.5 2v5.5h23V17A2.5 2.5 0 0 0 22 15v2.5z\"/><path d=\"M5.5 22.5V25M22.5 22.5V25M14 6v11.5\"/>",
  "<path class=\"s\" d=\"M14 5 1.5 11 14 17l12.5-6z\"/><path d=\"M7 14.5V20c4 4 10 4 14 0v-5.5M25.5 11.5V20\"/>",
  "<circle cx=\"10\" cy=\"9.5\" r=\"4.5\"/><path d=\"M2.5 24c0-9.5 15-9.5 15 0z\"/><path d=\"M18 5.5a4.2 4.2 0 0 1 0 8M20.5 17c3 .8 5 3 5 7h-3.5\"/>",
  "<circle cx=\"14\" cy=\"14\" r=\"10.5\"/><circle class=\"s\" cx=\"9.2\" cy=\"14\" r=\"1.7\"/><circle class=\"s\" cx=\"14\" cy=\"14\" r=\"1.7\"/><circle class=\"s\" cx=\"18.8\" cy=\"14\" r=\"1.7\"/>",
];
const UI = {
  tag: "<path d=\"M4 5v8.5L15.5 25 25 15.5 13.5 4H5z\"/><circle class=\"s\" cx=\"9.5\" cy=\"9.5\" r=\"2\"/>",
  undo: "<path d=\"M9 5 4 10l5 5M4.5 10H17a6.5 6.5 0 0 1 0 13h-6\"/>",
  pen: "<path d=\"m5 23 1.2-5.5L19 4.7l4.3 4.3L10.5 21.8zM16 7.7l4.3 4.3\"/>",
  bin: "<path d=\"M5 8h18M11 8V4.5h6V8M7.5 8l1 16h11l1-16M12 12.5v7M16 12.5v7\"/>",
  home: "<path d=\"M5 12.5 14 5l9 7.5V24h-6v-7h-6v7H5z\"/>",
  bkl: "<path d=\"M7 4h15v20H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM9.5 4v20M14 9.5h4M14 14h4\"/>",
  vasooli: "<path d=\"M12.5 4.5a9.7 9.7 0 0 0 0 19.4zM16.5 4.5a9.7 9.7 0 0 1 0 19.4z\"/>",
  insights: "<path d=\"M6 24v-8M14 24V6M22 24V12\"/>",
  "g-trip": "<path d=\"M2.5 24h23M13 24c0-7 1-12 3-16M16 8c-4-4-9-3-11 1 4-1 8-1 11-1zM16 8c1-5 6-6 9-3-3 0-6 1-9 3zM16 8c4-1 8 2 8 7-2-4-5-6-8-7z\"/><circle class=\"s\" cx=\"6\" cy=\"16\" r=\"2\"/>",
  "g-phone": "<rect x=\"8\" y=\"3\" width=\"12\" height=\"22\" rx=\"3\"/><path d=\"M12.5 21.5h3\"/>",
  "g-ride": "<circle cx=\"6.5\" cy=\"19\" r=\"4\"/><circle cx=\"21.5\" cy=\"19\" r=\"4\"/><path d=\"M6.5 19 10 11.5h7.5l4 7.5M10 11.5 14 19h3.500M17.500 11.500 16.500 7H20M7.500 11.500h4\"/>",
  "g-home": "<path d=\"M5 12.5 14 5l9 7.500V24h-6v-7h-6v7H5z\"/>",
  "g-wedding": "<circle cx=\"10\" cy=\"17.500\" r=\"6.500\"/><circle cx=\"18\" cy=\"17.500\" r=\"6.500\"/><path class=\"s\" d=\"m10 4 3 3-3 4-3-4z\"/>",
  "g-safety": "<path d=\"M3 15C3 1 25 1 25 15c-2-2.500-5-2.500-7.300 0-2-2.500-5.400-2.500-7.400 0C8 12.500 5 12.500 3 15zM14 14v8c0 4 5 4 5 .500M14 3v1.500\"/>",
  "g-other": "<path d=\"m14 3.500 3.200 6.800 7.300 1-5.300 5.200 1.300 7.500-6.500-3.600L7.500 24l1.300-7.500-5.300-5.200 7.300-1z\"/>",
  search: "<circle cx=\"12\" cy=\"12\" r=\"7.5\"/><path d=\"m17.5 17.5 6 6\"/>",
  back: "<path d=\"M17 5 8 14l9 9\"/>",
  mail: "<rect x=\"3.5\" y=\"6\" width=\"21\" height=\"16\" rx=\"3\"/><path d=\"m4.5 8.5 9.5 7 9.5-7\"/>",
  camera: "<path d=\"M4 9.5a2 2 0 0 1 2-2h3.5L11.5 5h5l2 2.5H22a2 2 0 0 1 2 2V21a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z\"/><circle cx=\"14\" cy=\"15\" r=\"4\"/>",
  people: "<circle cx=\"10\" cy=\"9.5\" r=\"4.5\"/><path d=\"M2.5 24c0-9.5 15-9.5 15 0z\"/><path d=\"M18 5.5a4.2 4.2 0 0 1 0 8M20.5 17c3 .8 5 3 5 7h-3.5\"/>",
  sound: "<path d=\"M4 11v6h4.5l6.5 5V6l-6.5 5zM19 10.5a5 5 0 0 1 0 7M21.5 7a10 10 0 0 1 0 14\"/>",
  silent: "<path d=\"M4 11v6h4.5l6.5 5V6l-6.5 5zM19 11l6 6M25 11l-6 6\"/>",
  mic: "<rect x=\"10\" y=\"3.5\" width=\"8\" height=\"13\" rx=\"4\"/><path d=\"M5.5 13.5a8.5 8.5 0 0 0 17 0M14 22v3.5\"/>",
  phone: "<path class=\"s\" d=\"M9.5 3.5 5.5 5C4 14 14 24 23 22.5l1.5-4-6-3-2.5 2.5c-2.5-1-5-3.5-6-6l2.5-2.5z\"/>",
};
export type IconName = keyof typeof UI;
const svg = (html: string) => <svg className="ic" viewBox="0 0 28 28" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
export const Icon = ({ name }: { name: IconName }) => svg(UI[name]);
export const TagIcon = ({ tag }: { tag?: string }) => svg(TAGS[tagIndex(tag)]);
export const Cross = () => (
  <svg className="xx" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M2 2l10 10M12 2 2 12" />
  </svg>
);
export const Chevron = () => (
  <svg className="ch" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M2 4.5 7 10l5-5.5" />
  </svg>
);

const FACE = "<path d=\"M46 70C46 32 154 32 154 70V114C154 150 128 170 100 170S46 150 46 114Z\" fill=\"#c07a49\"/><path d=\"M41 94C30 44 56 8 116 8 158 8 172 46 159 94 157 82 153 74 146 60 118 68 84 65 64 52 54 64 47 76 41 94Z\" fill=\"#141c33\"/><path d=\"M51 92H95Q96 119 75 120 53 120 51 92ZM105 92H149Q147 120 125 120 104 119 105 92ZM94 97h12\" fill=\"#141c33\" stroke=\"#141c33\" stroke-width=\"4\"/><path d=\"M100 131C91 124 78 128 72 135 66 141 58 139 57 131 51 143 62 151 75 148 86 146 95 143 100 138 105 143 114 146 125 148 138 151 149 143 143 131 142 139 134 141 128 135 122 128 109 124 100 131Z\" fill=\"#141c33\"/><path d=\"M84 140Q100 152 116 140\" fill=\"none\" stroke=\"#5c2a17\" stroke-width=\"6\" stroke-linecap=\"round\"/>";
export const Face = () => <svg viewBox="30 4 140 170" aria-hidden="true" dangerouslySetInnerHTML={{ __html: FACE }} />;

const BHAI = "<path d=\"M70 140h60v60H70z\" fill=\"#9c5a34\"/><path d=\"M-44 262V222C-34 198 22 188 70 178L100 208 130 178C178 188 234 198 244 222V262Z\" fill=\"#9c1458\"/><path d=\"M68 178 100 212 132 178 128 170H72Z\" fill=\"#9c5a34\"/><path d=\"M70 170 48 184 76 208 100 211Z\" fill=\"#760b41\"/><path d=\"M130 170 152 184 124 208 100 211Z\" fill=\"#760b41\"/><g class=\"hd\"><g class=\"ear l\"><circle cx=\"43\" cy=\"106\" r=\"13\" fill=\"#a9643b\"/></g><g class=\"ear r\"><circle cx=\"157\" cy=\"106\" r=\"13\" fill=\"#a9643b\"/><circle cx=\"160\" cy=\"117\" r=\"3.6\" fill=\"#ffbf1f\"/></g><path d=\"M46 70C46 32 154 32 154 70V114C154 150 128 170 100 170S46 150 46 114Z\" fill=\"#c07a49\"/><path d=\"M44 70V114Q49 119 53 108L58 60ZM156 70V114Q151 119 147 108L142 58Z\" fill=\"#141c33\"/><path d=\"M41 94C30 44 56 8 116 8 158 8 172 46 159 94 157 82 153 74 146 60 118 68 84 65 64 52 54 64 47 76 41 94Z\" fill=\"#141c33\"/><path d=\"M72 41C90 53 116 54 137 45M80 29C98 38 120 38 138 30\" fill=\"none\" stroke=\"#4a5b8c\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M96.5 66h7l-1.5 19h-4z\" fill=\"#d3142a\"/><g><ellipse cx=\"76\" cy=\"103\" rx=\"13\" ry=\"10\" fill=\"#fff\"/><ellipse cx=\"124\" cy=\"103\" rx=\"13\" ry=\"10\" fill=\"#fff\"/><g class=\"pup\"><circle cx=\"76\" cy=\"104\" r=\"5.5\" fill=\"#141c33\"/><circle cx=\"124\" cy=\"104\" r=\"5.5\" fill=\"#141c33\"/></g></g><path class=\"brow l\" d=\"M58 86Q74 77 90 85\" fill=\"none\" stroke=\"#141c33\" stroke-width=\"7\" stroke-linecap=\"round\"/><path class=\"brow r\" d=\"M110 85Q126 77 142 86\" fill=\"none\" stroke=\"#141c33\" stroke-width=\"7\" stroke-linecap=\"round\"/><g class=\"shades\"><path d=\"M50 95 46 92M150 95l4-3M94 98q6-5 12 0\" stroke=\"#ffbf1f\" stroke-width=\"4.5\" fill=\"none\"/><path d=\"M51 92H95Q96 119 75 120 53 120 51 92ZM105 92H149Q147 120 125 120 104 119 105 92Z\" fill=\"#141c33\" stroke=\"#ffbf1f\" stroke-width=\"4\" stroke-linejoin=\"round\"/><path d=\"M60 100l9 12M114 100l9 12\" stroke=\"#7d90c4\" stroke-width=\"4\" stroke-linecap=\"round\"/></g><path class=\"mo\" d=\"M100 131C91 124 78 128 72 135 66 141 58 139 57 131 51 143 62 151 75 148 86 146 95 143 100 138 105 143 114 146 125 148 138 151 149 143 143 131 142 139 134 141 128 135 122 128 109 124 100 131Z\" fill=\"#141c33\"/><path class=\"m m-smirk\" d=\"M89 153Q102 159 115 150\" fill=\"none\" stroke=\"#5c2a17\" stroke-width=\"4\" stroke-linecap=\"round\"/><path class=\"m m-flat\" d=\"M90 154H110\" fill=\"none\" stroke=\"#5c2a17\" stroke-width=\"4\" stroke-linecap=\"round\"/><path class=\"m m-grin\" d=\"M83 148Q100 153 117 148 114 164 100 164T83 148Z\" fill=\"#fff\" stroke=\"#5c2a17\" stroke-width=\"3\" stroke-linejoin=\"round\"/></g>";
export const Bhai = () => <svg viewBox="0 0 200 220" width="200" height="220" dangerouslySetInnerHTML={{ __html: BHAI }} />;

const PENDANT = "<circle cx=\"35\" cy=\"5\" r=\"5\" fill=\"none\" stroke=\"#c98300\" stroke-width=\"3.5\"/><path d=\"M35 8 63 22V56L35 72 7 56V22Z\" fill=\"#c98300\" stroke=\"#c98300\" stroke-width=\"6\" stroke-linejoin=\"round\"/><path d=\"M35 11 60 24V54L35 68 10 54V24Z\" fill=\"#ffbf1f\" stroke=\"#ffbf1f\" stroke-width=\"4\" stroke-linejoin=\"round\"/><g class=\"talk\"><rect x=\"23\" y=\"16\" width=\"24\" height=\"33\" rx=\"12\" fill=\"#141c33\"/><path d=\"M17 38a18 18 0 0 0 36 0M35 57v5\" fill=\"none\" stroke=\"#141c33\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M30.5 25h9M30.5 30h9M30.5 25h3c5.5 0 5.5 9 0 9h-2.5l6.5 7\" fill=\"none\" stroke=\"#ffbf1f\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><path class=\"rs\" d=\"M23 22h24M23 32h24M23 22h8c14 0 14 20 0 20h-7l16 17\" fill=\"none\" stroke=\"#141c33\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect class=\"stop\" x=\"24\" y=\"28\" width=\"22\" height=\"22\" rx=\"4\" fill=\"#141c33\"/><g class=\"off\"><rect x=\"27\" y=\"20\" width=\"16\" height=\"25\" rx=\"8\" fill=\"#141c33\"/><path d=\"M20 36a15 15 0 0 0 30 0M35 52v7M17 20 53 58\" fill=\"none\" stroke=\"#141c33\" stroke-width=\"3.6\" stroke-linecap=\"round\"/></g>";
export const Pendant = () => <svg viewBox="0 0 70 74" width="100%" height="100%" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PENDANT }} />;

export const GoogleG = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.89c2.28-2.1 3.53-5.19 3.53-8.87Z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.89-3c-1.08.72-2.45 1.15-4.04 1.15-3.11 0-5.75-2.1-6.69-4.92H1.3v3.09A12 12 0 0 0 12 24Z" />
    <path fill="#FBBC05" d="M5.31 14.32A7.2 7.2 0 0 1 4.93 12c0-.8.14-1.59.38-2.32V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4.01-3.09Z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.59l4.01 3.09c.94-2.82 3.58-4.93 6.69-4.93Z" />
  </svg>
);

/** Bhai with his chain as one standalone picture, for images drawn outside the page. */
export const bhaiPicture = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -6 320 306" width="960" height="918"><style>.m{opacity:0}.m-grin{opacity:1}.talk,.stop,.off{display:none}</style>${BHAI}<path d="M-60 217H260V300H-60Z" fill="#9c1458"/><path d="M50 190Q72 226 100 236 128 226 150 190" fill="none" stroke="#ffd768" stroke-width="5" stroke-linecap="round" stroke-dasharray=".1 7.4"/><g transform="translate(76 232) scale(.68)">${PENDANT}</g></svg>`;
