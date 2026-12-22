import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

const FILTER_INPUT = { name: "Filter my items" };

export const filterInput = () => screen.getByRole("textbox", FILTER_INPUT);

export const filterItems = (user: UserEvent, text: string) => user.type(filterInput(), text);
