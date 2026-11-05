import type { Table, Col } from "./erd";
/** Re-open the editor on a blank slate (template or new) instead of loading the last saved diagram. */
export const isFresh = () => /[?&](template|new)=/.test(window.location.search);
export const MERMAID_TEMPLATES: Record<string, string> = {
  Flowchart: "flowchart TD\n  A[Upload file] --> B{Valid?}\n  B -- Yes --> C[Queue job]\n  B -- No --> D[Show error]\n  C --> E[Convert]\n  E --> F[Download]",
  "Sequence (UML)": "sequenceDiagram\n  Client->>Gateway: POST /appointments\n  Gateway->>Appointments: create\n  Appointments->>Doctors: check availability\n  Doctors-->>Appointments: slot free\n  Appointments-->>Client: 201 Created",
  "Class (UML)": "classDiagram\n  class Patient {\n    +UUID id\n    +String fullName\n  }\n  class Appointment {\n    +Date startsAt\n    +cancel()\n  }\n  Patient \"1\" --> \"*\" Appointment",
  "State (UML)": "stateDiagram-v2\n  [*] --> Queued\n  Queued --> Processing\n  Processing --> Completed\n  Processing --> Failed\n  Failed --> Queued: retry\n  Completed --> [*]",
  "Use case (UML)": "flowchart LR\n  patient([Patient])\n  admin([Admin])\n  subgraph System[Hospital system]\n    book((Book appointment))\n    cancel((Cancel appointment))\n    login((Log in))\n    manage((Manage doctors))\n  end\n  patient --> book\n  patient --> cancel\n  admin --> manage\n  book -. include .-> login\n  cancel -. include .-> login",
  "Activity (UML)": "flowchart TD\n  s((Start)) --> a[Receive request]\n  a --> d{Valid?}\n  d -- no --> r[Send error] --> e((End))\n  d -- yes --> f[\" \"]\n  f --> p1[Charge card]\n  f --> p2[Reserve stock]\n  p1 --> j[\" \"]\n  p2 --> j\n  j --> c[Confirm order] --> e",
  "Component (UML)": "flowchart LR\n  subgraph Web[Web tier]\n    ui[Next.js app]\n  end\n  subgraph Core[Backend]\n    api[API gateway]\n    users[User service]\n    patients[Patient service]\n  end\n  db[(PostgreSQL)]\n  ui -- REST --> api\n  api --> users\n  api --> patients\n  users --> db\n  patients --> db",
  "Deployment (UML)": "flowchart TB\n  subgraph Host1[Server app-01 with Docker]\n    web[\"Container: web\"]\n    worker[\"Container: worker\"]\n  end\n  subgraph Host2[Server db-01]\n    pg[(PostgreSQL 16)]\n  end\n  user([Browser]) -- HTTPS --> web\n  web -- TCP 5432 --> pg\n  worker -- TCP 5432 --> pg",
  ER: "erDiagram\n  PATIENT ||--o{ APPOINTMENT : books\n  DOCTOR ||--o{ APPOINTMENT : attends",
};
const col = (name: string, type = "text", o: Partial<Col> = {}): Col => ({ name, type, pk: false, nullable: true, unique: false, ref: "", ...o });
const pk = () => col("id", "uuid", { pk: true, nullable: false });
const fk = (name: string, ref: string) => col(name, "uuid", { nullable: false, ref });
const req = (name: string, type = "text") => col(name, type, { nullable: false });
export const ERD_TEMPLATES: Record<string, Table[]> = {
  "Hospital management": [
    { name: "patients", cols: [pk(), req("full_name"), col("born_on", "timestamptz")] }, { name: "doctors", cols: [pk(), req("full_name"), col("speciality")] },
    { name: "appointments", cols: [pk(), fk("patient_id", "patients.id"), fk("doctor_id", "doctors.id"), req("starts_at", "timestamptz")] }],
  "E-commerce": [
    { name: "customers", cols: [pk(), col("email", "varchar(255)", { nullable: false, unique: true })] }, { name: "products", cols: [pk(), req("name"), req("price", "numeric(12,2)")] },
    { name: "orders", cols: [pk(), fk("customer_id", "customers.id"), req("placed_at", "timestamptz")] }, { name: "order_items", cols: [pk(), fk("order_id", "orders.id"), fk("product_id", "products.id"), req("quantity", "integer")] }],
  "Blog": [{ name: "authors", cols: [pk(), req("name")] }, { name: "posts", cols: [pk(), fk("author_id", "authors.id"), req("title"), col("body")] }, { name: "comments", cols: [pk(), fk("post_id", "posts.id"), req("body")] }],
};
export const CATALOG = [
  ...Object.keys(MERMAID_TEMPLATES).map((key) => ({ kind: "mermaid" as const, key })),
  ...Object.keys(ERD_TEMPLATES).map((key) => ({ kind: "erd" as const, key })),
];
export const DESCRIPTIONS: Record<string, string> = {
  Flowchart: "A decision flow with a yes/no branch.", "Sequence (UML)": "Requests passing between services.", "Class (UML)": "Classes, attributes and relationships.", "State (UML)": "A job moving through states.",
  "Use case (UML)": "Actors and what they can do.", "Activity (UML)": "A workflow with parallel steps.", "Component (UML)": "Tiers and the services inside them.", "Deployment (UML)": "Containers on servers.", ER: "A small entity-relationship diagram.",
  "Hospital management": "Patients, doctors and appointments.", "E-commerce": "Customers, products, orders and items.", Blog: "Authors, posts and comments.",
};
