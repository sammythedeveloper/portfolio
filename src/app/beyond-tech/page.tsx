import SidebarNav from "@/components/widgets/Navbar";
import NatureExperience from "@/components/story/NatureExperience";
import Recovery from "@/components/story/Recovery";

export default function BeyondTechPage() {
  return (
    <main className="min-h-screen bg-black">
      <SidebarNav />
      <NatureExperience />
      <Recovery />
    </main>
  );
}
