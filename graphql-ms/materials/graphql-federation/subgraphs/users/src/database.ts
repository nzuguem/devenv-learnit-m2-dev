// Données en mémoire du subgraph users : c'est la seule source de vérité des User.

export interface User {
    id: string;
    fullName: string;
    email: string;
}

export const users: User[] = [
    { id: 'u1', fullName: 'Alice Johnson', email: 'alice@example.com' },
    { id: 'u2', fullName: 'Bob Smith', email: 'bob@example.com' },
    { id: 'u3', fullName: 'Carol Williams', email: 'carol@example.com' },
];
