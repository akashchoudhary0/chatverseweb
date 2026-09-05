"use client";

import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-gray-900">

      {/* Navbar */}
      <nav className="flex h-16 items-center justify-between border-b border-gray-200 px-6 md:px-12">

        <Link
          href="/"
          className="text-2xl font-bold text-gray-900"
        >
          ChatVerse
        </Link>

        <div className="flex items-center gap-3">

          <Link
            href="/login"
            className="rounded-lg px-4 py-2 font-medium text-gray-700 hover:bg-gray-100"
          >
            Login
          </Link>

          <Link
            href="/register"
            className="rounded-lg bg-gray-900 px-5 py-2 font-medium text-white hover:bg-gray-700"
          >
            Get Started
          </Link>

        </div>

      </nav>

      {/* Hero */}
      <section className="flex min-h-[calc(100vh-64px)] items-center justify-center px-6">

        <div className="max-w-4xl text-center">

          <div className="mb-6 inline-flex rounded-full bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700">
            💬 Real-time communication
          </div>

          <h1 className="text-5xl font-bold tracking-tight md:text-7xl">
            Connect.
            <br />
            Chat.
            <br />
            <span className="text-gray-500">
              Stay connected.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-gray-600">
            ChatVerse is a modern real-time messaging platform
            that lets you connect with people, send messages,
            and stay connected instantly.
          </p>

          {/* Buttons */}
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">

            <Link
              href="/register"
              className="rounded-xl bg-gray-900 px-7 py-3 font-semibold text-white transition hover:bg-gray-700"
            >
              Create Account →
            </Link>

            <Link
              href="/login"
              className="rounded-xl border border-gray-300 px-7 py-3 font-semibold text-gray-900 transition hover:bg-gray-100"
            >
              Login
            </Link>

          </div>

          {/* Features */}
          <div className="mt-16 grid gap-4 text-left md:grid-cols-3">

            <div className="rounded-2xl border border-gray-200 p-5">
              <div className="mb-3 text-2xl">
                ⚡
              </div>

              <h3 className="font-semibold">
                Real-time Messaging
              </h3>

              <p className="mt-2 text-sm text-gray-600">
                Send and receive messages instantly using
                real-time communication.
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 p-5">
              <div className="mb-3 text-2xl">
                🔒
              </div>

              <h3 className="font-semibold">
                Secure
              </h3>

              <p className="mt-2 text-sm text-gray-600">
                Authentication and protected user
                conversations keep your account secure.
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 p-5">
              <div className="mb-3 text-2xl">
                👥
              </div>

              <h3 className="font-semibold">
                Connect with People
              </h3>

              <p className="mt-2 text-sm text-gray-600">
                Search for users and start conversations
                easily.
              </p>
            </div>

          </div>

        </div>

      </section>

    </main>
  );
}