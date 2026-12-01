import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

export async function openEditDialog(user: UserEvent, itemName: string) {
    const card = screen.getByRole("article", { name: itemName });
    await user.click(within(card).getByRole("button", { name: `Actions for ${itemName}` }));
    await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
    return screen.findByRole("dialog", { name: "Edit wanted item" });
}
