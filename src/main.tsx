import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import "./index.css";
import { AuthProvider } from "./lib/auth";
import { Layout } from "./components/Layout";
import { Home } from "./routes/Home";
import { Builder } from "./routes/Builder";
import { MyPosts } from "./routes/MyPosts";
import { Review } from "./routes/Review";
import { NotFound } from "./routes/NotFound";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/create/:format", element: <Builder /> },
      { path: "/edit/:id", element: <Builder /> },
      { path: "/my", element: <MyPosts /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  // Client review page stands alone: no app navigation.
  { path: "/p/:id", element: <Review /> },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>,
);
