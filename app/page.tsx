import { AfterHours } from "@/components/AfterHours";
import { DayJob } from "@/components/DayJob";
import { Puzzle } from "@/components/Puzzle";
import { Receipts } from "@/components/Receipts";
import { Reel } from "@/components/Reel";
import { Stage } from "@/components/Stage";
import { Years } from "@/components/Years";

export default function Home() {
  return (
    <main id="main">
      <Stage />
      <DayJob />
      <Puzzle />
      <AfterHours />
      <Reel />
      <Years />
      <Receipts />
    </main>
  );
}
