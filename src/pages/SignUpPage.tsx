import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthStage } from "../auth/AuthStage";
import { Field } from "../components/ui";
import { createSupabaseComponentClient } from "../utils/supabase/component";
import { api } from "../utils/trpc/api";

export function SignUpPage() {
  const navigate = useNavigate();
  const supabase = createSupabaseComponentClient();
  const apiUtils = api.useUtils();

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [password, setPassword] = useState("");

  const { mutateAsync: handleNewUser } = api.profiles.handleNewUser.useMutation();

  const signUp = async () => {
    const cleanEmail = email.trim();

    // The browser accepts emails like "test@test"; require a real-looking address.
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(cleanEmail)) {
      window.alert("please enter a valid email address, like name@unc.edu");
      return;
    }

    // If someone else is still logged in in this browser, log them out first,
    // so a failed sign up never drops you back into their account.
    const { data: current } = await supabase.auth.getSession();
    if (current.session && current.session.user.email !== cleanEmail.toLowerCase()) {
      await supabase.auth.signOut();
      await apiUtils.invalidate();
    }

    let { data, error } = await supabase.auth.signUp({ email: cleanEmail, password });
    // Already made the account (e.g. the invite code was wrong last time)? Log in and finish setting up.
    if (error && /already registered/i.test(error.message)) {
      ({ data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password }));
    }
    if (error) {
      window.alert(error.message);
      return;
    }
    if (!data.session) {
      window.alert("Supabase wants you to confirm your email first. Turn off \"Confirm email\" in Supabase (see the setup guide), then sign up again.");
      return;
    }
    try {
      await handleNewUser({ name, inviteCode: inviteCode.trim() || undefined });
    } catch (err) {
      // e.g. a wrong invite code: you can fix it and press sign up again.
      window.alert(err instanceof Error ? err.message : "couldn't finish sign up");
      return;
    }
    await apiUtils.invalidate();
    navigate("/");
  };

  return (
    <AuthStage>
      <article className="card login-square">
      <h1 className="display small">roominate</h1>
      <p className="script">make an account for your house.</p>
      <form className="stack-form" onSubmit={(event) => { event.preventDefault(); void signUp(); }}>
        <Field label="name"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="alex" required /></Field>
        <Field label="email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@unc.edu" required /></Field>
        <Field label="password"><input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>
        <Field label="invite code (leave empty to start a new house)">
          <input value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} placeholder="k3x9qa" />
        </Field>
        <button className="btn btn-dark" type="submit">sign up</button>
      </form>
      <Link className="btn btn-login" to="/login">have an account? log in</Link>
      </article>
    </AuthStage>
  );
}