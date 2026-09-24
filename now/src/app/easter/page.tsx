import type { Metadata } from "next";
import { EasterClientPage } from "./components/EasterClientPage";

export const metadata: Metadata = {
    title: "A tiny world",
    description:
        "A hidden low-poly hill of mint and teal, a quiet dog, and a few memories worth finding.",
};

export default function EasterPage() {
    return <EasterClientPage />;
}
