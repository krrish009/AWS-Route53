"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import TopNavigation from "@cloudscape-design/components/top-navigation";
import Input from "@cloudscape-design/components/input";
import { routes } from "../../config/navigation";
import { useAuth } from "../auth/AuthProvider";
import Alert from "@cloudscape-design/components/alert";
import Modal from "@cloudscape-design/components/modal";
import SpaceBetween from "@cloudscape-design/components/space-between";
import { useConsoleTheme } from "./ThemeProvider";

export default function TopNavbar() {
  const router = useRouter();
  const {dark,toggle}=useConsoleTheme();
  const [shortcuts,setShortcuts]=useState(false);
  const { user, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  async function logout() {
    setSigningOut(true);
    setLogoutError("");
    try { await signOut(); }
    catch { setLogoutError("Sign out failed. Please try again."); }
    finally { setSigningOut(false); }
  }
  const [query, setQuery] = useState("");
  const [noMatch, setNoMatch] = useState(false);

  function search() {
    const term = query.trim().toLowerCase();
    if (!term) return;
    const match = routes.find(route => route.text.toLowerCase().includes(term));
    if (!match) { setNoMatch(true); return; }
    setNoMatch(false);
    setQuery("");
    router.push(match.href);
  }

  return (
    <header id="console-header">
      <TopNavigation
        identity={{ href: "/dashboard", title: "aws · Demo" }}
        search={
          <form className="console-search" role="search" onSubmit={event => { event.preventDefault(); search(); }}>
            <Input name="console-search" type="search" value={query} placeholder="Search"
              ariaLabel="Search Route 53 pages" invalid={noMatch}
              onChange={({ detail }) => { setQuery(detail.value); setNoMatch(false); }} />
            {noMatch && <span role="status" className="console-search-message">No matching page</span>}
          </form>
        }
        utilities={[
          { type: "menu-dropdown", text: "Services", iconName: "menu", ariaLabel: "Services",
            items: routes.map(route => ({ id: route.href, text: route.text, href: route.href })) },
          { type: "menu-dropdown", iconName: "notification", ariaLabel: "Notifications", items: [{ id: "none", text: "No notifications", disabled: true }] },
          { type: "menu-dropdown", iconName: "settings", ariaLabel: "Settings", items: [{ id: "theme", text: dark?"Switch to light mode":"Switch to dark mode" }, {id:"shortcuts",text:"Keyboard shortcuts"}], onItemClick:({detail})=>{if(detail.id==="theme")toggle();if(detail.id==="shortcuts")setShortcuts(true);} },
          { type: "menu-dropdown", text: "Global", ariaLabel: "Region: Global",
            items: [{ id: "global", text: "Global (Route 53)", disabled: true }] },
          { type: "menu-dropdown", text: user?.username ?? "Demo account", description: "Local simulation",
            items: [{ id: "account", text: "Account ID: " + (user?.account_id ?? "Demo"), disabled: true }, { id: "identity", text: "Mock user — no AWS connection", disabled: true }, { id: "logout", text: signingOut ? "Signing out…" : "Sign out", disabled: signingOut }],
            onItemClick: ({ detail }) => { if (detail.id === "logout") void logout(); } },
        ]}
        i18nStrings={{ searchIconAriaLabel: "Search", searchDismissIconAriaLabel: "Close search",
          overflowMenuTriggerText: "More", overflowMenuTitleText: "All navigation options",
          overflowMenuBackIconAriaLabel: "Back", overflowMenuDismissIconAriaLabel: "Close menu" }}
      />
      {shortcuts&&<Modal visible header="Keyboard shortcuts" onDismiss={()=>setShortcuts(false)}><SpaceBetween size="s"><div>Alt + Shift + H — Hosted zones</div><div>Alt + Shift + N — Create zone or record on its list page</div><div>Alt + Shift + D — Toggle theme</div><div>Alt + Shift + S — Focus global search</div></SpaceBetween></Modal>}
      {logoutError && <Alert type="error" dismissible onDismiss={() => setLogoutError("")}>{logoutError}</Alert>}
    </header>
  );
}
