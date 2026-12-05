import { redirect } from "next/navigation";
import Logo from "@/components/Logo";
import PublicHeader from "@/components/PublicHeader";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const faqs = [
  {
    q: "What is Reconnect?",
    a: "Reconnect is a school-centered digital wellbeing app. Each school gets its own community where students and teachers can share news, ask questions, join clubs and talk about their feelings.",
  },
  {
    q: "How do I join my school?",
    a: "Ask your school for its school code, then press Sign up and choose Teacher or Student. A school's head teacher can press Create to open a new school account and get the code.",
  },
  {
    q: "Is the Feelings corner really anonymous?",
    a: "Yes. Students can post anonymously and other students only see a friendly name like “Anonymous Panda”. Teachers can remove unkind posts but cannot see who wrote an anonymous post.",
  },
  {
    q: "What do teachers see about screen time?",
    a: "Teachers and the head of school can see how long students spend on Reconnect each day, so they can start a kind conversation when someone spends too long online.",
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect("/home");

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="flex-1 px-6 pb-16 pt-12 sm:px-14">
        <div className="flex justify-center">
          <Logo />
        </div>

        <section className="mt-16 max-w-[1500px]">
          <h2 className="text-base font-semibold">About:</h2>

          <ol className="mt-3 list-none space-y-5 pl-2 text-[15px]">
            <li>
              <h3 className="font-semibold">
                <span className="mr-1.5 font-normal text-brand">1.</span>Background and Problem Identification
              </h3>
              <div className="mt-2 space-y-3 pl-5 font-light leading-7 text-white/90">
                <p>
                  In an increasingly interconnected world, social media has become an integral part of students&apos;
                  everyday lives. Platforms such as Instagram, TikTok, and YouTube allow young people to communicate,
                  explore their interests, and access information with unprecedented convenience. However, behind these
                  seemingly harmless interactions lies a complex system of recommendation algorithms that continuously
                  learns from users&apos; behavior to determine what content they see. While these algorithms are designed
                  to maximize engagement, they can also contribute to excessive screen time, unhealthy social
                  comparisons, and dependence on online validation. Students may gradually find themselves trapped in
                  cycles of passive consumption, spending hours scrolling through content while having fewer
                  opportunities to engage in meaningful real-world activities.
                </p>
                <p>
                  Furthermore, the effects of social media extend beyond individual screen time. Online environments can
                  expose students to cyberbullying, unrealistic expectations, and the pressure to maintain a particular
                  image. At the same time, students who experience loneliness, stress, or emotional difficulties may
                  lack accessible and comfortable spaces in which to express themselves and seek support. Although
                  schools and organizations have introduced digital detox campaigns, screen time restrictions, and
                  awareness programs, these approaches often focus on limiting harmful behaviors rather than addressing
                  the underlying motivations that make social media so appealing. Simply telling students to put down
                  their phones does not necessarily provide them with a meaningful alternative.
                </p>
              </div>
            </li>
            <li>
              <h3 className="font-semibold">
                <span className="mr-1.5 font-normal text-brand">2.</span>Project Overview and Objectives
              </h3>
              <div className="mt-2 space-y-3 pl-5 font-light leading-7 text-white/90">
                <p>
                  To address these challenges, our team proposes Reconnect, a school-centered digital wellbeing
                  application designed to promote positive online interactions, strengthen student communities, and
                  encourage healthier relationships with technology. Rather than treating technology as something
                  students must avoid, Reconnect aims to transform it into a tool that facilitates self-discovery,
                  emotional support, and real-world connections.
                </p>
                <p>
                  The project&apos;s primary objective is to create a supportive digital ecosystem in which students can
                  express themselves without fear of judgment, discover people with shared interests, and participate in
                  activities beyond their screens. By integrating mental health awareness, personalized recommendations,
                  community engagement, and digital habit tracking, the application seeks to address both the
                  psychological and social dimensions of students&apos; digital experiences.
                </p>
              </div>
            </li>
          </ol>
        </section>

        <section className="mt-14 max-w-[1100px]">
          <h2 className="text-base font-semibold">Questions &amp; answers:</h2>
          <div className="mt-4 space-y-3 pl-2">
            {faqs.map((f) => (
              <details key={f.q} className="group rounded-xl bg-panel px-5 py-3 open:bg-card">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-medium">
                  {f.q}
                  <span className="ml-4 text-brand transition group-open:rotate-45">＋</span>
                </summary>
                <p className="mt-2 text-sm font-light leading-6 text-white/80">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="flex flex-wrap items-start justify-between gap-6 bg-brand px-6 py-4 text-sm font-medium sm:px-14">
        <div>Credits:</div>
        <div className="grid grid-cols-2 gap-x-24 gap-y-1 text-right">
          <span className="text-left">Full name</span>
          <span>Number</span>
          <span className="text-left">Gmail</span>
          <span>Company&apos;s number</span>
        </div>
      </footer>
    </div>
  );
}
