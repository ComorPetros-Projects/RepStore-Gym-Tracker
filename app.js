
const $ = id => document.getElementById(id);

const starterDays = [
  {
    name: "Day 1",
    focus: "BACK & BICEPS",
    exercises: [
      "Lat pull down",
      "High row machine",
      "Pulley row",
      "Circular row",
      "Peck back",
      "Alternate bicep curls machine",
      "Hammer curls seated"
    ]
  },
  {
    name: "Day 2",
    focus: "QUADRICEPS & HAMSTRINGS",
    exercises: [
      "Leg extension",
      "Leg press quads",
      "Bulgarian split squat",
      "Hip thrust",
      "Leg curl seated",
      "Leg curl lying",
      "Standing calf raise"
    ]
  },
  {
    name: "Day 3",
    focus: "CHEST & TRICEPS",
    exercises: [
      "Vertical chest press",
      "Incline chest press machine",
      "Peck deck",
      "Panatta flies",
      "Side laterals dumbbells",
      "Dips machine",
      "Barbell push down"
    ]
  },
  {
    name: "Day 4",
    focus: "SHOULDERS & ARMS",
    exercises: [
      "Shoulder press machine",
      "Side laterals machine",
      "Face pulls",
      "Barbell bicep curls",
      "Rope hammer curls",
      "Rope tricep extension",
      "Overhead tricep extension machine"
    ]
  },
  {
    name: "Day 5",
    focus: "LOWER BODY",
    exercises: [
      "Single leg extension",
      "Adductors",
      "Hack squat machine",
      "Abductors",
      "Single leg curl",
      "Goblet squat dumbbell",
      "Calf press"
    ]
  }
];

function makeDays() {
  return starterDays.map(day => ({
    ...day,
    exercises: day.exercises.map(name => ({
      name,
      sets: 4,
      reps: "12-10-8-6",
      rest: 60,
      status: "pending"
    }))
  }));
}

let state;

try {
  state = JSON.parse(localStorage.getItem("gymtrack-data"));
} catch {
  state = null;
}

if (!state || !Array.isArray(state.days) || !state.days.length) {
  state = { days: makeDays(), history: [] };
}

if (!Array.isArray(state.history)) state.history = [];

// Fix the Day 4 / Day 5 order from the earlier version,
// while keeping the user's existing exercise progress.
if (
  state.days.length >= 5 &&
  state.days[3].focus === "LOWER BODY" &&
  state.days[4].focus === "SHOULDERS & ARMS"
) {
  [state.days[3].focus, state.days[4].focus] =
    [state.days[4].focus, state.days[3].focus];

  [state.days[3].exercises, state.days[4].exercises] =
    [state.days[4].exercises, state.days[3].exercises];
}

let currentDay = 0;
let selectedExercise = null;
let editingExercise = false;

let sessionStart = null;
let sessionElapsed = 0;

let exerciseStart = null;
let exerciseElapsed = 0;

let sessionInterval = null;
let exerciseInterval = null;

const save = () => {
  localStorage.setItem("gymtrack-data", JSON.stringify(state));
};

const current = () => state.days[currentDay];

const time = seconds => {
  const s = Math.floor(seconds);
  return [
    String(Math.floor(s / 3600)).padStart(2, "0"),
    String(Math.floor(s / 60) % 60).padStart(2, "0"),
    String(s % 60).padStart(2, "0")
  ].join(":");
};

function getSessionSeconds() {
  return sessionElapsed +
    (sessionStart ? (Date.now() - sessionStart) / 1000 : 0);
}

function stopExerciseTimer() {
  if (exerciseStart) {
    exerciseElapsed += (Date.now() - exerciseStart) / 1000;
    exerciseStart = null;
  }

  clearInterval(exerciseInterval);
  exerciseInterval = null;

  if ($("exerciseStartBtn")) {
    $("exerciseStartBtn").textContent = "Start Exercise";
  }
}

function stopSessionTimer() {
  if (sessionStart) {
    sessionElapsed = getSessionSeconds();
    sessionStart = null;
  }

  clearInterval(sessionInterval);
  sessionInterval = null;
}

function updateTimers() {
  $("sessionTimer").textContent = time(getSessionSeconds());
  $("totalTimer").textContent = time(getSessionSeconds());

  if ($("detailDialog").open) {
    const elapsed = exerciseElapsed +
      (exerciseStart ? (Date.now() - exerciseStart) / 1000 : 0);

    $("exerciseTimer").textContent = time(elapsed).slice(3);
  }
}

function startSession() {
  if (sessionStart) return;

  sessionStart = Date.now();
  $("sessionStatus").textContent = "Workout in progress";

  sessionInterval = setInterval(updateTimers, 250);
  updateTimers();
}

function stopSession() {
  if (!sessionStart && sessionElapsed === 0) return;

  stopExerciseTimer();
  stopSessionTimer();

  const seconds = Math.round(getSessionSeconds());

  state.history.unshift({
    date: new Date().toLocaleString(),
    day: current().name,
    duration: seconds,
    completed: current().exercises.filter(x => x.status === "done").length,
    skipped: current().exercises.filter(x => x.status === "skipped").length
  });

  save();

  sessionElapsed = 0;
  $("sessionTimer").textContent = "00:00:00";
  $("totalTimer").textContent = "00:00:00";
  $("sessionStatus").textContent = `Workout saved: ${time(seconds)}`;

  render();
}

function render() {
  const day = current();

  $("dayTabs").innerHTML = "";

  state.days.forEach((d, i) => {
    const button = document.createElement("button");

    button.className = "day-tab" + (i === currentDay ? " active" : "");
    button.textContent = d.name;

    button.onclick = () => {
      currentDay = i;
      render();
    };

    $("dayTabs").append(button);
  });

  $("dayName").textContent = day.name;
  $("dayFocus").textContent = day.focus;

  const exercises = day.exercises;
  const done = exercises.filter(x => x.status === "done").length;
  const skipped = exercises.filter(x => x.status === "skipped").length;
  const finished = done + skipped;

  $("completedCount").textContent = done;
  $("skippedCount").textContent = skipped;

  $("progressText").textContent =
    `${finished} of ${exercises.length} exercises completed or skipped`;

  $("progressBar").style.width =
    (exercises.length ? finished / exercises.length * 100 : 0) + "%";

  $("exerciseList").innerHTML = "";

  exercises.forEach((exercise, i) => {
    const card = document.createElement("article");
    card.className = "exercise-card";

    const info = document.createElement("div");
    const number = document.createElement("p");
    const name = document.createElement("h3");
    const details = document.createElement("p");
    const status = document.createElement("span");

    number.className = "number";
    number.textContent = String(i + 1).padStart(2, "0");

    name.textContent = exercise.name;

    details.textContent =
      `${exercise.sets} Sets · ${exercise.reps} Reps · ${exercise.rest}s Rest`;

    status.className = "status " + exercise.status;

    status.textContent =
      exercise.status === "done" ? "DONE" :
      exercise.status === "skipped" ? "SKIPPED" : "NOT STARTED";

    info.append(number, name, details, status);
    card.append(info);

    const arrow = document.createElement("strong");
    arrow.textContent = "›";
    card.append(arrow);

    card.onclick = () => openExercise(i);

    $("exerciseList").append(card);
  });

  renderHistory();
  save();
}

function openExercise(index) {
  selectedExercise = index;
  editingExercise = false;

  exerciseElapsed = 0;
  stopExerciseTimer();

  const ex = current().exercises[index];

  $("detailName").textContent = ex.name;
  $("detailSets").textContent = ex.sets;
  $("detailReps").textContent = ex.reps;
  $("detailRest").textContent = ex.rest + "s";
  $("exerciseTimer").textContent = "00:00";

  $("doneBtn").disabled = ex.status === "done";
  $("skipBtn").disabled = ex.status === "skipped";
  $("resetExerciseBtn").disabled = ex.status === "pending";

  $("detailDialog").showModal();
}

function closeExercise() {
  stopExerciseTimer();

  if ($("detailDialog").open) {
    $("detailDialog").close();
  }
}

function openExerciseForm(index = null) {
  editingExercise = index !== null;

  const ex = editingExercise ? current().exercises[index] : null;

  $("exerciseDialogTitle").textContent =
    editingExercise ? "Edit Exercise" : "Add Exercise";

  $("exerciseName").value = ex?.name || "";
  $("exerciseSets").value = ex?.sets ?? 4;
  $("exerciseReps").value = ex?.reps || "12-10-8-6";
  $("exerciseRest").value = ex?.rest ?? 60;

  $("exerciseForm").dataset.index = index ?? "";
  $("exerciseDialog").showModal();
}

$("exerciseForm").onsubmit = event => {
  event.preventDefault();

  const data = {
    name: $("exerciseName").value.trim(),
    sets: Number($("exerciseSets").value),
    reps: $("exerciseReps").value.trim(),
    rest: Number($("exerciseRest").value),
    status: "pending"
  };

  if (!data.name || data.sets < 1 || data.rest < 0) return;

  const index = $("exerciseForm").dataset.index;

  if (editingExercise && index !== "") {
    data.status = current().exercises[Number(index)].status;
    current().exercises[Number(index)] = data;
  } else {
    current().exercises.push(data);
  }

  $("exerciseDialog").close();
  save();
  render();
};

$("cancelExercise").onclick = () => $("exerciseDialog").close();

$("addExerciseBtn").onclick = () => openExerciseForm();

$("editExerciseBtn").onclick = () => {
  const index = selectedExercise;
  closeExercise();
  openExerciseForm(index);
};

$("deleteExerciseBtn").onclick = () => {
  if (!confirm("Delete this exercise?")) return;

  current().exercises.splice(selectedExercise, 1);

  closeExercise();
  save();
  render();
};

$("closeDetail").onclick = closeExercise;

$("exerciseStartBtn").onclick = () => {
  if (exerciseStart) return;

  startSession();

  exerciseStart = Date.now();
  exerciseInterval = setInterval(updateTimers, 250);

  $("exerciseStartBtn").textContent = "Exercise Running";
};

function finishExercise(status) {
  stopExerciseTimer();

  current().exercises[selectedExercise].status = status;

  closeExercise();
  save();
  render();
}

$("doneBtn").onclick = () => finishExercise("done");
$("skipBtn").onclick = () => finishExercise("skipped");

// Reset just the selected exercise.
$("resetExerciseBtn").onclick = () => {
  if (selectedExercise === null) return;

  stopExerciseTimer();

  current().exercises[selectedExercise].status = "pending";
  exerciseElapsed = 0;

  $("exerciseTimer").textContent = "00:00";

  closeExercise();
  save();
  render();
};

$("addDayBtn").onclick = () => {
  const name = prompt("Day name:", `Day ${state.days.length + 1}`);
  if (!name?.trim()) return;

  const focus = prompt("Muscle group:", "CUSTOM WORKOUT");
  if (focus === null) return;

  state.days.push({
    name: name.trim(),
    focus: focus.trim(),
    exercises: []
  });

  currentDay = state.days.length - 1;
  save();
  render();
};

$("editDayBtn").onclick = () => {
  const day = current();

  const name = prompt("Day name:", day.name);
  if (!name?.trim()) return;

  const focus = prompt("Muscle group:", day.focus);
  if (focus === null) return;

  day.name = name.trim();
  day.focus = focus.trim();

  save();
  render();
};

$("deleteDayBtn").onclick = () => {
  if (state.days.length === 1) {
    alert("Keep at least one day.");
    return;
  }

  if (!confirm("Delete this entire day?")) return;

  state.days.splice(currentDay, 1);
  currentDay = Math.min(currentDay, state.days.length - 1);

  save();
  render();
};

$("skipDayBtn").onclick = () => {
  current().exercises.forEach(ex => {
    if (ex.status === "pending") ex.status = "skipped";
  });

  save();
  render();
};

// Reset only the selected day.
$("resetDayBtn").onclick = () => {
  if (!confirm("Reset all exercises in this day?")) return;

  current().exercises.forEach(ex => {
    ex.status = "pending";
  });

  save();
  render();
};

// Reset progress across all days, keeping the exercises and history.
$("resetWorkoutBtn").onclick = () => {
  if (!confirm("Reset the entire workout? All days will return to NOT STARTED.")) {
    return;
  }

  stopExerciseTimer();
  stopSessionTimer();

  sessionElapsed = 0;
  exerciseElapsed = 0;
  sessionStart = null;
  exerciseStart = null;

  state.days.forEach(day => {
    day.exercises.forEach(ex => {
      ex.status = "pending";
    });
  });

  currentDay = 0;
  selectedExercise = null;

  $("sessionTimer").textContent = "00:00:00";
  $("totalTimer").textContent = "00:00:00";
  $("sessionStatus").textContent = "Ready to start";

  save();
  render();
  updateTimers();
};

$("startBtn").onclick = startSession;
$("stopBtn").onclick = stopSession;

function renderHistory() {
  $("historyList").innerHTML = "";

  if (!state.history.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No workout history yet.";
    $("historyList").append(empty);
    return;
  }

  state.history.forEach(item => {
    const div = document.createElement("div");
    div.className = "history-item";

    const heading = document.createElement("strong");
    heading.textContent = `${item.day} — ${item.date}`;

    const info = document.createElement("p");
    info.textContent =
      `${time(item.duration)} · ${item.completed} Done · ${item.skipped} Skipped`;

    div.append(heading, info);
    $("historyList").append(div);
  });
}

$("clearHistoryBtn").onclick = () => {
  if (!confirm("Clear all workout history?")) return;

  state.history = [];
  save();
  render();
};

$("themeBtn").onclick = () => {
  document.body.classList.toggle("light");

  localStorage.setItem(
    "gymtrack-theme",
    document.body.classList.contains("light") ? "light" : "dark"
  );
};

if (localStorage.getItem("gymtrack-theme") === "light") {
  document.body.classList.add("light");
}

render();
updateTimers();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.error("Service Worker error:", error));
  });
}
