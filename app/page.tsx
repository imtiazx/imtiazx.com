import { AfterHours } from "@/components/AfterHours";
import { Clips } from "@/components/Clips";
import { DayJob } from "@/components/DayJob";
import { Puzzle } from "@/components/Puzzle";
import { Receipts } from "@/components/Receipts";
import { Stage } from "@/components/Stage";
import { Years } from "@/components/Years";

export default function Home() {
  return (
    <main id="main">
      <Stage />
      <DayJob />
      <Puzzle />
      <AfterHours />
      <Clips />
      <Years />
      <Receipts />
    </main>
  );
}
