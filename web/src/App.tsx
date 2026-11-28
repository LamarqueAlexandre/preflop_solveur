import { Link, Outlet, type RouteObject } from "react-router";
import { BestResponsePage } from "./pages/BestResponsePage";
import { BestResponseResultPage } from "./pages/BestResponseResultPage";
import { EditorPage } from "./pages/EditorPage";
import { SolutionsPage } from "./pages/SolutionsPage";
import { SpotPage } from "./pages/SpotPage";
import { TRAINING_PATH } from "./paths";
import { TrainingSessionPage } from "./training/TrainingSessionPage";
import { TrainingSetupPage } from "./training/TrainingSetupPage";
import { TrainingSummaryPage } from "./training/TrainingSummaryPage";

function Layout() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-2xl font-bold">
          <Link to="/">Préflop Expresso 3-max</Link>
        </h1>
        <nav className="flex gap-4 text-sm">
          <Link to="/" className="underline hover:text-white">
            Bibliothèque
          </Link>
          <Link to={TRAINING_PATH} className="underline hover:text-white">
            Entraînement
          </Link>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

/** Route table, shared by the app (browser router) and the tests (memory router). */
export const routes: RouteObject[] = [
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <SolutionsPage /> },
      { path: "solutions/:fingerprint", element: <SpotPage /> },
      { path: "solutions/:fingerprint/:nodeId", element: <SpotPage /> },
      { path: "solutions/:fingerprint/:nodeId/edit", element: <EditorPage /> },
      { path: "solutions/:fingerprint/best-response", element: <BestResponsePage /> },
      { path: "best-response/:jobId", element: <BestResponseResultPage /> },
      { path: "training", element: <TrainingSetupPage /> },
      { path: "training/:sessionId", element: <TrainingSessionPage /> },
      { path: "training/:sessionId/summary", element: <TrainingSummaryPage /> },
    ],
  },
];
