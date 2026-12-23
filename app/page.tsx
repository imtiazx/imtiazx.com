import { AfterHours } from "@/components/AfterHours";
import { DayJob } from "@/components/DayJob";
import { Puzzle } from "@/components/Puzzle";
import { Receipts } from "@/components/Receipts";
import { Reel } from "@/components/Reel";
import { Stage } from "@/components/Stage";
import { Years } from "@/components/Years";

// One story, in order: what I do, what I build, proof that it moves, your turn,
// how I got here, and the paperwork.
export default function Home() {
  return (
    <main id="main">
      <Stage />
      <DayJob />
      <AfterHours />
      <Reel />
      <Puzzle />
      <Years />
      <Receipts />
    </main>
  );
}
