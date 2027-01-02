import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "What we store",
  description: "What AeroCode keeps about you, who else sees it and how to delete it.",
};

const SECTIONS = [
  {
    title: "What we keep",
    items: [
      "Your name, email address and profile picture, which GitHub or Google sends us when you sign in, along with the access tokens they issue. We never see your password.",
      "Your playgrounds and the files in them, and your chats about them.",
      "For each challenge: your edits, the time you spent, the hints and guesses you used, your chat with the coach and a list of the steps you took.",
      "Your speed rounds: the bugs you were shown, and your score.",
      "Challenges you make from your own code.",
    ],
  },
  {
    title: "Who can see it",
    items: [
      "Your results are private unless you turn on a public profile in Settings. That page shows your name, picture, statistics and latest fixes. It never shows your email address, playgrounds or code.",
      "With a public profile, your name and picture are also on the weekly speed round list, where everyone who is signed in can see them.",
      "If you open a challenge that someone shared with you, that person can see your name and how you got on. The challenge tells you so.",
      "Anyone with the link to a challenge you made can read its code and see your name on it.",
    ],
  },
  {
    title: "Who helps us run it",
    items: [
      "MongoDB Atlas stores the data and Vercel runs the site.",
      "Groq answers AI requests. When you use the coach, the chat, suggestions or a draft, your question and the code it's about are sent there.",
      "Your code runs in your own browser, on StackBlitz's WebContainer software. We don't run it on our servers.",
    ],
  },
  {
    title: "Cookies",
    items: [
      "One cookie keeps you signed in, and one remembers whether the sidebar is open. There are no advertising or tracking cookies.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl px-5 py-16">
      <h1 className="text-4xl font-bold tracking-tight">What we store</h1>
      {SECTIONS.map(({ title, items }) => (
        <section key={title} className="mt-10">
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-10">
        <h2 className="text-xl font-bold tracking-tight">Deleting it</h2>
        <p className="mt-3 leading-relaxed">
          Go to{" "}
          <Link href="/dashboard/settings" className="underline underline-offset-4">
            Settings
          </Link>{" "}
          and choose Delete account. That removes everything above from our database right away. For anything else, open
          an issue on{" "}
          <a href="https://github.com/ayushYadav1107/aerocode/issues" className="underline underline-offset-4">
            GitHub
          </a>
          .
        </p>
      </section>
    </article>
  );
}
