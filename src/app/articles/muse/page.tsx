import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "I Let Muse Post for Me | Samson D.",
  description:
    "A real-world experiment using Meta's Muse AI to research and draft tech updates for X, while keeping human approval in the loop.",
};

const serif = {
  fontFamily: "var(--font-instrument-serif), Georgia, serif",
} as const;

export default function MuseArticle() {
  return (
    <main className="min-h-screen bg-second-base text-text-main">
      <article className="mx-auto max-w-2xl px-6 py-16 md:py-24">
        <Link
          href="/#case-study"
          className="inline-flex items-center gap-1 text-sm text-text-muted transition-colors hover:text-text-main"
        >
          <ArrowLeft size={16} />
          Back
        </Link>

        <header className="mt-10">
          <p className="text-[11px] uppercase tracking-[0.2em] text-text-muted">
            Article · December 2026
          </p>
          <h1 style={serif} className="mt-4 text-4xl leading-tight md:text-5xl">
            I Let Muse Post for Me, and I Approved Every Word
          </h1>
        </header>

        <div className="mt-10 flex flex-col gap-6 text-lg leading-relaxed text-text-muted">
          <p>
            For three weeks, I ran an experiment. I used an AI agent powered by
            Meta&#39;s Muse to research and draft tech updates for my X account.
            It ran every two hours throughout the day, looking for relevant
            stories and turning them into potential posts.
          </p>

          <p>
            But there was one rule: nothing went live without my approval. I
            reviewed every draft, made edits when necessary, and decided what
            was worth publishing. The agent handled much of the repetitive work,
            while I remained responsible for what went out under my name.
          </p>

          <h2
            style={serif}
            className="pt-6 text-3xl leading-tight text-text-main"
          >
            What Muse is
          </h2>
          <p>
            Muse is Meta&#39;s family of AI models, developed by Meta
            Superintelligence Labs. What caught my attention was the direction
            toward AI agents: systems capable of working through multistep tasks
            rather than simply answering individual questions.
          </p>

          <p>
            I wanted to see whether an agent could take over one of the more
            repetitive parts of maintaining a presence on social media: finding
            relevant technology news, understanding the important details, and
            turning those stories into updates worth sharing.
          </p>

          <h2
            style={serif}
            className="pt-6 text-3xl leading-tight text-text-main"
          >
            The setup
          </h2>
          <p>
            I configured the agent to look for technology-related updates
            throughout the day, running on a two-hour cycle. Its job was to
            identify relevant stories, summarize the important details, and
            prepare posts that matched the way I communicate on X.
          </p>

          <p>
            Each cycle gave me drafts to review. I could approve a post, edit it
            to make it sound more natural, or reject it entirely. Publishing
            remained a human decision. I wasn&#39;t interested in giving an AI
            unrestricted access to my account and letting it speak for me
            without supervision.
          </p>

          <h2
            style={serif}
            className="pt-6 text-3xl leading-tight text-text-main"
          >
            Why the approval step matters
          </h2>
          <p>
            Automating content creation sounds convenient until you consider
            what can go wrong. An agent might repeat a story, misunderstand a
            product announcement, overlook important context, or make a claim
            that the original source never supported.
          </p>

          <p>
            That&#39;s why keeping myself in the loop was important. Muse could
            handle the research and initial writing, but I still had the final
            say. My account represents my opinions and interests, and I wanted
            to keep it that way.
          </p>

          <h2
            style={serif}
            className="pt-6 text-3xl leading-tight text-text-main"
          >
            What worked
          </h2>
          <p>
            The biggest improvement was consistency. Instead of having to find
            interesting stories and think about what to post throughout the day,
            I had an agent doing that groundwork for me.
          </p>

          <p>
            It also made staying active on X feel less like another task
            competing for my attention. I could spend less time searching for
            topics and more time reviewing content, participating in
            conversations, and engaging with other people in the tech community.
          </p>

          <h2
            style={serif}
            className="pt-6 text-3xl leading-tight text-text-main"
          >
            What didn&#39;t
          </h2>
          <p>
            AI-generated drafts still need human judgment. Not every technology
            story deserves a post, and not every interesting headline has enough
            substance to become a meaningful update. Some drafts also need
            refinement before they sound natural enough to publish.
          </p>

          <p>
            I learned that the quality of the output depends heavily on the
            instructions given to the agent. A specific brief produces more
            relevant updates, while a vague one can lead to generic content.
            Human review isn&#39;t just a safety net; it&#39;s part of making
            the entire process useful.
          </p>

          <h2
            style={serif}
            className="pt-6 text-3xl leading-tight text-text-main"
          >
            Results
          </h2>
          <p>
            Interestingly, the biggest change I&#39;ve noticed hasn&#39;t been
            follower growth. It&#39;s been engagement.
          </p>

          <p>
            Having a more consistent flow of relevant technology updates has
            given me more opportunities to participate in conversations on X.
            Rather than focusing exclusively on increasing my follower count,
            I&#39;ve become more interested in building an active presence and
            getting people to interact with the content I share.
          </p>

          <p>
            This is still an ongoing experiment, so I&#39;m not treating the
            results as a definitive measure of what AI-generated content can
            achieve. But the experience has shown me something valuable: an AI
            agent can help maintain consistency without taking away the human
            element.
          </p>

          <h2
            style={serif}
            className="pt-6 text-3xl leading-tight text-text-main"
          >
            What I&#39;d tell anyone trying this
          </h2>
          <p>
            Start with a specific brief. Tell the agent what topics matter, what
            kind of updates you&#39;re interested in, and how you want your
            writing to sound. Keep human approval mandatory, and verify factual
            claims against original sources before publishing.
          </p>

          <p>
            Most importantly, don&#39;t confuse automation with authenticity.
            Just because an AI can write something doesn&#39;t mean it&#39;s
            something you should publish.
          </p>

          <p>
            The useful part of an agent like Muse isn&#39;t that it works
            without you. It&#39;s that it handles the repetitive parts of the
            process that don&#39;t require your judgment, leaving you more time
            to focus on the parts that do.
          </p>
        </div>
      </article>
    </main>
  );
}
