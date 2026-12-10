import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import { useAuth } from "../context/AuthProvider";

export default function Layout() {
  const { profile, signOut } = useAuth();
  const firstName = profile?.fullName.split(" ")[0];

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        userName={firstName}
        onSignOut={profile ? signOut : undefined}
      />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}
