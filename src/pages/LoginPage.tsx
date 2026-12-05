import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthStage } from "../auth/AuthStage";
import { Field } from "../components/ui";
import { createSupabaseComponentClient } from "../utils/supabase/component";
import { api } from "../utils/trpc/api";

export function LoginPage() {
  const navigate = useNavigate();
  const supabase = createSupabaseComponentClient();
  const apiUtils = api.useUtils();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const logIn = async () => {
    const cleanEmail = email.trim();

    // Log out whoever was here before, so a wrong password doesn't leave you in their account.
    const { data: current } = await supabase.auth.getSession();
    if (current.session && current.session.user.email !== cleanEmail.toLowerCase()) {
      await supabase.auth.signOut();
      await apiUtils.invalidate();
    }

    const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    if (error) {
      window.alert(error.message);
    } else {
      await apiUtils.invalidate();
      navigate("/");
    }
  };

  return (
    <AuthStage>
      <article className="card login-square">
        <h1 className="display small">roominate</h1>
        <p className="script">welcome back!</p>
        <form className="stack-form" onSubmit={(event) => { event.preventDefault(); void logIn(); }}>
          <Field label="email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
          <Field label="password"><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>
          <button className="btn btn-dark" type="submit">log in</button>
        </form>
        <Link className="btn btn-signup" to="/signup">new here? sign up</Link>
      </article>
    </AuthStage>
  );
}
