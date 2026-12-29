import { compile } from "tailwindcss";

const MOTION_STYLES = ["shared", "buying", "outcomes", "receiving", "selling", "still"];
const STYLES_FOLDER = "@/shared/ui/styles/action-motions";
const UTILITIES = "@tailwind utilities;";
const LINE_BREAK = "\n";

const readStyle = (name: string) => Bun.file(Bun.resolveSync(`${STYLES_FOLDER}/${name}.css`, import.meta.dir)).text();

const listClasses = (root: Element) => [...root.querySelectorAll("[class]")].flatMap(({ classList }) => [...classList]);

export async function addMotionStyles(root: Element) {
    const styles = await Promise.all(MOTION_STYLES.map(readStyle));
    const { build } = await compile([UTILITIES, ...styles].join(LINE_BREAK));
    const style = document.createElement("style");
    style.textContent = build(listClasses(root));
    document.head.append(style);
    return () => style.remove();
}
