import { getDb } from "@/lib/db";
import { isRegistrationClosed } from "@/lib/registration";
import HomePage from "./home-page";
export const revalidate = 60;
async function closing() {
  try { return (await (await getDb()).collection("settings").findOne({ _id: "main" as any }))?.closingDate as string | null; } catch { return null; }
}
export default async function Home() {
  const closingDate = await closing();
  return <HomePage closingDate={closingDate} initialRegistrationClosed={isRegistrationClosed(closingDate)} />;
}
