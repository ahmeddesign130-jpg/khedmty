"use client";

import { Icon } from "@/components/ui/icon";
import { useMemo, useState } from "react";

const messages: Record<string, string> = {
  terms_required: "Accept the terms of service before creating an account.",
  invalid: "Check the name, email and phone number.",
  password_policy: "The password does not meet the rules under the field.",
  phone: "Enter a valid Egyptian mobile number to complete your account.",
  address: "Enter your address in full.",
  birth_date: "Choose a valid date of birth.",
  role: "The account type is not valid.",
  exists: "This email is already registered. Try signing in.",
  email_send: "Could not send the verification code. Check the email settings and try again.",
  phone_send: "Could not send the verification code. Check the email settings and try again.",
  database: "Sign-up could not complete because of the database settings. Try again in a moment.",
  google_account_required: "This email is not registered on Togarya. Create your account with an email and password.",
};

export function RegisterForm({ error }: { error?: string }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"CUSTOMER" | "PROVIDER">("CUSTOMER");
  const rules = useMemo(() => ({
    length: password.length >= 10 && password.length <= 72,
    cases: /[A-Z]/.test(password) && /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  }), [password]);
  const validPassword = Object.values(rules).every(Boolean);

  const ruleClass = (passed: boolean) => passed ? "text-emerald-600" : "text-slate-500";

  return (
    <form action="/api/auth/register" method="POST" className="mt-6 space-y-4">
      {role === "PROVIDER" && <div className="rounded-2xl bg-orange-50 p-4">
        <p className="text-sm font-black text-orange-900">Create a seller account, step 1 of 4</p>
        <p className="mt-1 text-xs leading-6 text-orange-800">1) Create the account, 2) confirm your email, 3) complete your details and send the request to the team. The steps run one after another without signing in again.</p>
      </div>}
      <label className="terms-acceptance rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium leading-7 text-slate-700">
        <input type="checkbox" name="termsAccepted" value="yes" required className="mt-2 h-5 w-5 shrink-0 accent-orange-500"/>
        <span>I have read and accept the <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-orange-700 underline">terms of service</a> and the usage policy.</span>
      </label>
      <div>
        <label htmlFor="displayName" className="mb-1.5 block text-sm font-semibold text-slate-700">Name</label>
        <input id="displayName" name="displayName" type="text" autoComplete="name" minLength={2} maxLength={70} required placeholder="Enter your name" className="w-full px-4 py-3 text-sm"/>
      </div>
      <div>
        <label htmlFor="address" className="mb-1.5 block text-sm font-semibold text-slate-700">Full address</label>
        <input id="address" name="address" type="text" autoComplete="street-address" minLength={5} maxLength={250} required placeholder="Governorate, city, area, street and building number" className="w-full px-4 py-3 text-sm"/>
      </div>
      <div>
        <label htmlFor="dateOfBirth" className="mb-1.5 block text-sm font-semibold text-slate-700">Date of birth</label>
        <input id="dateOfBirth" name="dateOfBirth" type="date" autoComplete="bday" required max={new Date().toISOString().slice(0,10)} className="w-full px-4 py-3 text-sm"/>
        <p className="mt-1 text-xs text-slate-500">Pick the day, month and year from the calendar 📅</p>
      </div>
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required placeholder="name@example.com" dir="ltr" className="w-full px-4 py-3 text-sm text-left"/>
      </div>
      <div>
        <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-slate-700">Mobile number</label>
        <input id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel" pattern="01[0125][0-9]{8}" minLength={11} maxLength={11} required placeholder="01xxxxxxxxx" dir="ltr" className="w-full px-4 py-3 text-sm text-left"/>
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">Password</label>
        <div className="relative">
          <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Create a strong password" dir="ltr" className="w-full px-4 py-3 pe-12 text-sm text-left"/>
          <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="password-eye">
            {showPassword ? <Icon name="eyeOff" size={20} aria-hidden="true" /> : <Icon name="eye" size={20} aria-hidden="true" />}
          </button>
        </div>
        <div className="mt-2 grid grid-cols-1 gap-1 text-xs leading-5 sm:grid-cols-2" aria-live="polite">
          <span className={ruleClass(rules.length)}>• At least 10 characters</span>
          <span className={ruleClass(rules.cases)}>• An upper and a lower case letter (A / a)</span>
          <span className={ruleClass(rules.number)}>• At least one number (0–9)</span>
          <span className={ruleClass(rules.symbol)}>• A symbol such as # or *</span>
        </div>
      </div>
      <div>
        <label htmlFor="role" className="mb-1.5 block text-sm font-semibold text-slate-700">Account type</label>
        <select id="role" name="role" value={role} onChange={(event) => setRole(event.target.value as "CUSTOMER" | "PROVIDER")} required className="w-full px-4 py-3 text-sm">
          <option value="CUSTOMER">Customer - I want to place orders</option>
          <option value="PROVIDER">Seller - I want to receive orders</option>
        </select>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{messages[error] || messages.email_send}</p>}
      <button type="submit" disabled={!validPassword} className="w-full rounded-xl bg-orange-500 px-5 py-3.5 text-base font-semibold text-white shadow-md shadow-orange-500/15 disabled:cursor-wait disabled:opacity-70">
        Send the verification code to my email
      </button>
    </form>
  );
}
