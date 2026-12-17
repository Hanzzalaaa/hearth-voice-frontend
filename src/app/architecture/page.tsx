import Header from "@/features/Header";
import CallFlow from "./CallFlow";
import styles from "./architecture.module.css";

export const metadata = {
  title: "System architecture | Hearth",
  description:
    "Follow a Hearth voice call from audio to a confirmed simulated booking.",
};

export default function ArchitecturePage() {
  return (
    <>
      <Header />
      <main className={`wrap ${styles.page}`}>
        <h1>System architecture</h1>
        <p>How Hearth turns a voice conversation into a simulated booking.</p>
        <CallFlow />
      </main>
    </>
  );
}
