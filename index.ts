interface Task {
  id: number;
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  dueDate?: string;
  status: "todo" | "in-progress" | "completed";
  createdAt: string;
}

// var to use bootstrap modal
declare var bootstrap: any;
// init tasks array
let tasks: Task[] = [];
// global id for edit task
let editingId: number | null = null;

// init
document.addEventListener("DOMContentLoaded", () => {
  loadTasks();
  renderAll();
  setupForm();
});

// generate task Id
function generateId(): number {
  if (tasks.length === 0) return 1;
  return Math.max(...tasks.map((t) => t.id)) + 1;
}

// ofrmat id to 3 digits with leading zeros
function formatId(id: number): string {
  return id.toString().padStart(3, "0");
}

// save to local storage
function saveTasks(): void {
  localStorage.setItem("kanbanTasks", JSON.stringify(tasks));
}

// load tasks from local storage
function loadTasks(): void {
  const data = localStorage.getItem("kanbanTasks");
  if (data) tasks = JSON.parse(data);
}

// get class to card bassed on task status
function getColumnClass(status: Task["status"]): string {
  const map: Record<Task["status"], string> = {
    todo: "todo-card",
    "in-progress": "inprogress-card",
    completed: "completed-card",
  };
  return map[status];
}

// get card dot bassed on task status
function getDotClass(status: Task["status"]): string {
  const map: Record<Task["status"], string> = {
    todo: "dot-gray",
    "in-progress": "dot-warning",
    completed: "dot-success",
  };
  return map[status];
}

// form
function setupForm(): void {
  const form = document.getElementById("task-form") as HTMLFormElement;
  const modal = document.getElementById("taskModal")!;

  setupCharCounter("task-description", "char-count");
  
  modal.addEventListener("hidden.bs.modal", () => {
    editingId = null;
    form.reset();
    (document.getElementById("char-count") as HTMLElement).textContent =
      "0 / 500";
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const title = (
      document.getElementById("task-title") as HTMLInputElement
    ).value.trim();
    const desc = (
      document.getElementById("task-description") as HTMLTextAreaElement
    ).value.trim();
    const priority = (
      document.querySelector(".form-select") as HTMLSelectElement
    ).value as Task["priority"];
    const dueDate = (
      document.querySelector('input[type="date"]') as HTMLInputElement
    ).value;

    if (!title) return;

    if (editingId !== null) {
      const task = tasks.find((t) => t.id === editingId);
      if (task) {
        task.title = title;
        task.description = desc;
        task.priority = priority;
        task.dueDate = dueDate || undefined;
      }
      editingId = null;
    } else {
      const newTask: Task = {
        id: generateId(),
        title,
        description: desc,
        priority,
        dueDate: dueDate || undefined,
        status: "todo",
        createdAt: new Date().toISOString(),
      };
      tasks.push(newTask);
    }

    saveTasks();
    renderAll();

    const modalInstance = bootstrap.Modal.getInstance(
      document.getElementById("taskModal")!,
    );
    modalInstance.hide();
  });
}

// render tasks
function renderAll(): void {
  clearColumns();
  renderColumn("todo");
  renderColumn("in-progress");
  renderColumn("completed");
  updateCounters();
}

// clear all columns before re-rendering
function clearColumns(): void {
  document.querySelectorAll(".task-card").forEach((el) => el.remove());
  document.querySelectorAll(".no-tasks").forEach((el) => el.remove());
}

// render a specific column based on status
function renderColumn(status: Task["status"]): void {
  const colClass = getColumnClass(status);
  const column = document.querySelector(
    `.${colClass} .card-body`,
  ) as HTMLElement;

  if (!column) return;

  const filtered = tasks.filter((t) => t.status === status);

  if (filtered.length === 0) {
    renderEmpty(column);
    return;
  }

  filtered.forEach((task) => {
    const card = createTaskCard(task);
    column.appendChild(card);
  });
}

function createTaskCard(task: Task): HTMLElement {
  const template = document.getElementById(
    "task-template",
  ) as HTMLTemplateElement;
  const clone = template.content.cloneNode(true) as DocumentFragment;

  (clone.querySelector(".task-id") as HTMLElement).textContent =
    "#" + formatId(task.id);
  (clone.querySelector(".task-card-title") as HTMLElement).textContent =
    task.title;
  (clone.querySelector(".task-card-description") as HTMLElement).textContent =
    task.description || "—";

  const priorityBadge = clone.querySelector(
    ".badges .badge:first-child",
  ) as HTMLElement;
  priorityBadge.textContent =
    task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
  priorityBadge.className = `badge ${getPriorityClass(task.priority)}`;

  const dot = clone.querySelector(".dot") as HTMLElement;
  dot.className = `dot ${getDotClass(task.status)}`;

  const statusBadge = clone.querySelector(
    ".badges .badge:nth-child(2)",
  ) as HTMLElement;
  if (task.status === "completed") {
    statusBadge.className = "badge text-bg-success";
    statusBadge.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i>Done`;
  } else if (task.status === "in-progress") {
    statusBadge.className = "badge text-bg-warning text-dark";
    statusBadge.innerHTML = `<i class="fa-solid fa-spinner me-1"></i>In Progress`;
  } else {
    statusBadge.className = "badge text-bg-secondary";
    statusBadge.innerHTML = `<i class="fa-solid fa-clock me-1"></i>Pending`;
  }

  // Overdue check
  if (task.dueDate) {
    const due = new Date(task.dueDate);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    if (due < now && task.status !== "completed") {
      const overdueBadge = document.createElement("span");
      overdueBadge.className = "badge text-bg-danger";
      overdueBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation me-1"></i>Overdue`;
      clone.querySelector(".badges")!.appendChild(overdueBadge);
    }
  }

  // Due date display
  const dueDateEl = clone.querySelector(".dates span") as HTMLElement;
  if (task.dueDate) {
    const d = new Date(task.dueDate);
    dueDateEl.textContent = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  } else {
    dueDateEl.textContent = "No date";
  }

  // Created at display
  const createdAtEl = clone.querySelectorAll(".dates")[1] as HTMLElement;
  const created = new Date(task.createdAt);
  createdAtEl.setAttribute("title", `Created ${created.toLocaleString()}`);
  (createdAtEl.querySelector("span") as HTMLElement).textContent =
    created.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  // Task title strikethrough if completed
  if (task.status === "completed") {
    (clone.querySelector(".task-card-title") as HTMLElement).classList.add(
      "task-done",
    );
  } else {
    (clone.querySelector(".task-card-title") as HTMLElement).classList.remove(
      "task-done",
    );
  }

  // add action buttons based on task status
  setupCardActions(clone, task);

  return clone.firstElementChild as HTMLElement;
}

// render empty state when no tasks in column
function renderEmpty(container: HTMLElement): void {
  const template = document.getElementById(
    "empty-template",
  ) as HTMLTemplateElement;
  const clone = template.content.cloneNode(true) as DocumentFragment;
  container.appendChild(clone);
}

// setup action buttons for each card based on task status
function setupCardActions(fragment: DocumentFragment, task: Task): void {
  // Delete & Edit
  (fragment.querySelector(".delete-btn") as HTMLElement).addEventListener(
    "click",
    () => deleteTask(task.id),
  );

  (fragment.querySelector(".edit-btn") as HTMLElement).addEventListener(
    "click",
    () => editTask(task.id),
  );

  // Move buttons
  const actionContainer = fragment.querySelector(
    ".d-flex.flex-wrap.gap-2",
  ) as HTMLElement;
  actionContainer.innerHTML = "";

  if (task.status === "todo") {
    actionContainer.innerHTML = `
            <button class="btn start-btn">
                <i class="fa-solid fa-play"></i>
                <span>Start</span>
            </button>
            <button class="btn complete-btn">
                <i class="fa-solid fa-check"></i>
                <span>Complete</span>
            </button>`;

    actionContainer.children[0].addEventListener("click", () =>
      moveTask(task.id, "in-progress"),
    );
    actionContainer.children[1].addEventListener("click", () =>
      moveTask(task.id, "completed"),
    );
  }

  if (task.status === "in-progress") {
    actionContainer.innerHTML = `
            <button class="btn todo-btn">
                <i class="fa-solid fa-arrow-rotate-left"></i>
                <span>Todo</span>
            </button>
            <button class="btn complete-btn">
                <i class="fa-solid fa-check"></i>
                <span>Complete</span>
            </button>`;

    actionContainer.children[0].addEventListener("click", () =>
      moveTask(task.id, "todo"),
    );
    actionContainer.children[1].addEventListener("click", () =>
      moveTask(task.id, "completed"),
    );
  }

  if (task.status === "completed") {
    actionContainer.innerHTML = `
            <button class="btn todo-btn">
                <i class="fa-solid fa-arrow-rotate-left"></i>
                <span>Todo</span>
            </button>
            <button class="btn start-btn">
                <i class="fa-solid fa-play"></i>
                <span>Start</span>
            </button>`;

    actionContainer.children[0].addEventListener("click", () =>
      moveTask(task.id, "todo"),
    );
    actionContainer.children[1].addEventListener("click", () =>
      moveTask(task.id, "in-progress"),
    );
  }
}

// delete task by id
function deleteTask(id: number): void {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  renderAll();
}

// edit task by id
function editTask(id: number): void {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  editingId = id;

  (document.getElementById("task-title") as HTMLInputElement).value =
    task.title;
  (document.getElementById("task-description") as HTMLTextAreaElement).value =
    task.description;
  (document.querySelector(".form-select") as HTMLSelectElement).value =
    task.priority;
  (document.querySelector('input[type="date"]') as HTMLInputElement).value =
    task.dueDate || "";

  // Update char count display
  const charCount = document.getElementById("char-count") as HTMLElement;
  charCount.textContent = `${task.description.length} / 500`;

  const modal = new bootstrap.Modal(document.getElementById("taskModal")!);
  modal.show();
}

// move task to another column by updating its status
function moveTask(id: number, status: Task["status"]): void {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.status = status;
  saveTasks();
  renderAll();
}

// tasks counters
function updateCounters(): void {
  const counters = document.querySelectorAll(".todo-card-tasks");

  const counts: Record<Task["status"], number> = {
    todo: tasks.filter((t) => t.status === "todo").length,
    "in-progress": tasks.filter((t) => t.status === "in-progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  // Update each counter text based on the counts
  const cols: Task["status"][] = ["todo", "in-progress", "completed"];
  cols.forEach((status, i) => {
    const count = counts[status];
    counters[i].textContent = `${count} ${count === 1 ? "task" : "tasks"}`;
  });
}

// priority badge class
function getPriorityClass(priority: string): string {
  switch (priority) {
    case "high":
      return "text-bg-danger";
    case "medium":
      return "text-bg-warning text-dark";
    case "low":
      return "text-bg-secondary";
    default:
      return "text-bg-secondary";
  }
}

// character counter for description textarea
function setupCharCounter(
  textareaId: string,
  counterId: string,
  warningOffset: number = 50,
): void {
  const textarea = document.getElementById(
    textareaId,
  ) as HTMLTextAreaElement | null;
  const counter = document.getElementById(counterId) as HTMLElement | null;

  if (!textarea || !counter) return;

  const maxLength = Number(textarea.getAttribute("maxlength")) || 0;

  const updateCounter = () => {
    const currentLength = textarea.value.length;
    counter.textContent = `${currentLength} / ${maxLength}`;

    if (currentLength > maxLength - warningOffset) {
      counter.classList.remove("text-muted");
      counter.classList.add("text-danger");
    } else {
      counter.classList.remove("text-danger");
      counter.classList.add("text-muted");
    }
  };

  textarea.addEventListener("input", updateCounter);

  // Initialize on load
  updateCounter();
}
