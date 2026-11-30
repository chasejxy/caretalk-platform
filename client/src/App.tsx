
import { useState } from "react";

import { usePresence } from "./hooks/usePresence";
import { usePTT } from "./hooks/usePTT";

import { LoginForm } from "./components/LoginForm";
import { PushToTalk } from "./components/PushToTalk";

import { AIAssistant } from "./components/AIAssistant";

import type {
  Availability,
  OnlineAvailability
} from "./types/staff";

import "./App.css";

const statusLabels: Record<Availability, string> = {
  available: "Available",
  "do-not-disturb": "Do Not Disturb",
  away: "Away",
  offline: "Offline"
};

function App() {
  const {
    staff,
    staffId,
    session,
    registered,
    loading,
    error,
    login,
    logout,
    updateAvailability
  } = usePresence();

  const ptt = usePTT(staffId, registered);

  const [selectedStaffId, setSelectedStaffId] =
    useState<string | null>(null);

  const currentStaff = staff.find(
    member => member.id === staffId
  );

  const colleagues = staff.filter(
    member => member.id !== staffId
  );

  const availability =
    currentStaff?.availability ?? "available";

  const targetId =
    ptt.partnerId ?? selectedStaffId;

  const target = colleagues.find(
    member => member.id === targetId
  ) ?? null;

  const canInitiate =
    registered &&
    availability !== "away" &&
    availability !== "offline";

  const isExistingConversation =
    ptt.state !== null &&
    ptt.partnerId === target?.id;

  const isTargetReachable =
    target?.availability === "available" ||
    (
      target?.availability === "do-not-disturb" &&
      isExistingConversation
    );

  const canTalk =
    canInitiate &&
    isTargetReachable &&
    ptt.status !== "receiving" &&
    (
      !ptt.state?.speakerId ||
      ptt.state.speakerId === staffId
    );

  function handleLogout() {
    ptt.endConversation();
    setSelectedStaffId(null);
    logout();
  }

  function handleAvailability(
    value: OnlineAvailability
  ) {
    if (value !== "available") {
      ptt.endConversation();
    }

    updateAvailability(value);
  }

  return (
    <main className="app">
      <header className="app-header">
        <div className="brand">
          <div className="logo">C</div>

          <div>
            <h1>CareTalk</h1>
            <p className="subtitle">
              Healthcare communication workspace
            </p>
          </div>
        </div>

        {registered && (
          <span className="connection">
            Connected
          </span>
        )}
      </header>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {!session ? (
        <LoginForm
          loading={loading}
          onLogin={login}
        />
      ) : !registered ? (
        <section className="panel">
          <h2>Connecting...</h2>

          <p className="subtitle">
            Establishing a connection to CareTalk.
          </p>

          <button onClick={handleLogout}>
            Cancel
          </button>
        </section>
      ) : (
        <>
          <section className="panel profile">
            <div className="profile-info">
              <div className="avatar">
                {session.staff.name.charAt(0)}
              </div>

              <div>
                <h2>
                  Welcome, {session.staff.name}
                </h2>

                <p className="subtitle">
                  {session.staff.role}
                </p>
              </div>
            </div>

            <button onClick={handleLogout}>
              Sign Out
            </button>

            <div className="availability-control">
              <label
                className="field-label"
                htmlFor="availability"
              >
                Your availability
              </label>

              <div className="select-wrapper">
                <span
                  className={`status ${availability}`}
                />

                <select
                  id="availability"
                  value={availability}
                  onChange={event => {
                    handleAvailability(
                      event.target.value as OnlineAvailability
                    );
                  }}
                >
                  <option value="available">
                    Available
                  </option>

                  <option value="do-not-disturb">
                    Do Not Disturb
                  </option>

                  <option value="away">
                    Away
                  </option>
                </select>
              </div>
            </div>
          </section>

          <div className="workspace-grid">
            <section className="panel">
              <div className="section-header">
                <h2>Staff Directory</h2>

                <span className="subtitle">
                  {colleagues.length} colleagues
                </span>
              </div>

              <div className="staff-list">
                {colleagues.map(member => (
                  <div
                    key={member.id}
                    className={
                      `staff-card ${
                        targetId === member.id
                          ? "selected"
                          : ""
                      }`
                    }
                  >
                    <div className="avatar">
                      {member.name.charAt(0)}
                    </div>

                    <div className="staff-info">
                      <h3>{member.name}</h3>

                      <p className="subtitle">
                        {member.role}
                      </p>
                    </div>

                    <span
                      className={
                        `status ${member.availability}`
                      }
                    >
                      {statusLabels[member.availability]}
                    </span>

                    <button
                      className="talk-select"
                      disabled={
                        !canInitiate ||
                        member.availability !== "available" ||
                        ptt.holding ||
                        ptt.state !== null
                      }
                      onClick={() => {
                        setSelectedStaffId(member.id);
                      }}
                    >
                      Talk
                    </button>
                  </div>
                ))}

                {colleagues.length === 0 && (
                  <p className="subtitle">
                    No colleagues found.
                  </p>
                )}
              </div>
            </section>

            <PushToTalk
              target={target}
              status={ptt.status}
              holding={ptt.holding}
              canTalk={canTalk}
              hasSession={ptt.state !== null}
              remoteStream={ptt.remoteStream}
              error={ptt.error}
              onStart={() => {
                if (target && canTalk) {
                  ptt.startTalking(target.id);
                }
              }}
              onStop={ptt.stopTalking}
              onEnd={() => {
                ptt.endConversation();
                setSelectedStaffId(null);
              }}
            />
          </div>
        </>
      )}

      <footer className="app-footer">
        CareTalk · Healthcare Communication
      </footer>

      {session && registered && (
        <AIAssistant
          key={session.staff.id}
          token={session.token}
        />
      )}
    </main>
  );
}

export default App;
