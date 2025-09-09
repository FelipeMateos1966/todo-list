document.addEventListener('DOMContentLoaded', () => {
    // --- ELEMENTOS DEL DOM ---
    const taskList = document.getElementById('task-list');
    const newTaskInput = document.getElementById('new-task-input');
    const addTaskBtn = document.getElementById('add-task-btn');
    const projectList = document.getElementById('project-list');
    const addProjectBtn = document.getElementById('add-project-btn');
    const viewTitle = document.getElementById('view-title');
    const navItems = document.querySelectorAll('.nav-item');
    const themeToggle = document.getElementById('theme-toggle');

    // --- MODAL DE DETALLES ---
    const taskDetailModal = document.getElementById('task-detail-modal');
    const closeModalBtn = document.querySelector('.close-btn');
    const modalTaskTitle = document.getElementById('modal-task-title');
    const modalTaskProject = document.getElementById('modal-task-project');
    const modalTaskDueDate = document.getElementById('modal-task-due-date');
    const modalTaskPriority = document.getElementById('modal-task-priority');
    const modalTaskDescription = document.getElementById('modal-task-description');
    const saveTaskDetailsBtn = document.getElementById('save-task-details-btn');
    const deleteTaskBtn = document.getElementById('delete-task-btn');

    // --- ESTADO DE LA APLICACIÓN ---
    let state = {
        tasks: JSON.parse(localStorage.getItem('tasks')) || [],
        projects: JSON.parse(localStorage.getItem('projects')) || [{ id: 'inbox', name: 'Bandeja de Entrada' }],
        currentView: 'inbox', // inbox, today, upcoming, project-[id]
        currentTask: null, // ID de la tarea que se está editando
        theme: localStorage.getItem('theme') || 'light'
    };

    // --- FUNCIONES DE LÓGICA ---

    const saveState = () => {
        localStorage.setItem('tasks', JSON.stringify(state.tasks));
        localStorage.setItem('projects', JSON.stringify(state.projects));
        localStorage.setItem('theme', state.theme);
    };

    const getProjectName = (projectId) => {
        const project = state.projects.find(p => p.id === projectId);
        return project ? project.name : '';
    };

    const parseTaskInput = (input) => {
        const task = { name: input };
        // Prioridad: p1, p2, p3, p4
        const priorityMatch = input.match(/\bp([1-4])\b/);
        if (priorityMatch) {
            task.priority = parseInt(priorityMatch[1], 10);
            task.name = task.name.replace(priorityMatch[0], '').trim();
        }
        // Proyecto: #proyecto
        const projectMatch = input.match(/#(\w+)/);
        if (projectMatch) {
            const projectName = projectMatch[1].toLowerCase();
            let project = state.projects.find(p => p.name.toLowerCase() === projectName);
            if (!project) {
                project = { id: `proj-${Date.now()}`, name: projectMatch[1] };
                state.projects.push(project);
            }
            task.projectId = project.id;
            task.name = task.name.replace(projectMatch[0], '').trim();
        }
        // Fecha: mañana, today, 25/12
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (input.includes('mañana')) {
            const tomorrow = new Date(today);
            tomorrow.setDate(today.getDate() + 1);
            task.dueDate = tomorrow.toISOString().split('T')[0];
            task.name = task.name.replace('mañana', '').trim();
        } else if (input.includes('hoy')) {
            task.dueDate = today.toISOString().split('T')[0];
            task.name = task.name.replace('hoy', '').trim();
        }

        return task;
    };

    const addTask = (input) => {
        if (!input.trim()) return;

        const parsedTask = parseTaskInput(input);

        const newTask = {
            id: `task-${Date.now()}`,
            name: parsedTask.name,
            completed: false,
            projectId: parsedTask.projectId || 'inbox',
            dueDate: parsedTask.dueDate || null,
            priority: parsedTask.priority || 4, // Default a Baja
            description: ''
        };

        state.tasks.push(newTask);
        newTaskInput.value = '';
        saveState();
        render();
    };

    const toggleTaskCompletion = (taskId) => {
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            saveState();
            render();
        }
    };

    const openTaskDetails = (taskId) => {
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return;

        state.currentTask = taskId;
        modalTaskTitle.textContent = task.name;
        modalTaskDueDate.value = task.dueDate;
        modalTaskPriority.value = task.priority;
        modalTaskDescription.value = task.description;

        // Llenar select de proyectos
        modalTaskProject.innerHTML = state.projects.map(p => 
            `<option value="${p.id}" ${p.id === task.projectId ? 'selected' : ''}>${p.name}</option>`
        ).join('');

        taskDetailModal.style.display = 'block';
    };

    const closeTaskDetails = () => {
        state.currentTask = null;
        taskDetailModal.style.display = 'none';
    };

    const saveTaskDetails = () => {
        const task = state.tasks.find(t => t.id === state.currentTask);
        if (!task) return;

        task.name = modalTaskTitle.textContent;
        task.projectId = modalTaskProject.value;
        task.dueDate = modalTaskDueDate.value;
        task.priority = parseInt(modalTaskPriority.value, 10);
        task.description = modalTaskDescription.value;

        saveState();
        render();
        closeTaskDetails();
    };

    const deleteTask = () => {
        state.tasks = state.tasks.filter(t => t.id !== state.currentTask);
        saveState();
        render();
        closeTaskDetails();
    };

    const addProject = () => {
        const projectName = prompt('Nombre del nuevo proyecto:');
        if (projectName && projectName.trim()) {
            const newProject = { id: `proj-${Date.now()}`, name: projectName.trim() };
            state.projects.push(newProject);
            saveState();
            render();
        }
    };

    const setView = (view) => {
        state.currentView = view;
        navItems.forEach(item => {
            item.classList.toggle('active', item.dataset.view === view);
        });
        const projectNavItems = document.querySelectorAll('.project-item');
        projectNavItems.forEach(item => {
            item.classList.toggle('active', item.dataset.view === view);
        });
        render();
    };

    const applyTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
        state.theme = theme;
        saveState();
    };

    const toggleTheme = () => {
        const newTheme = state.theme === 'light' ? 'dark' : 'light';
        applyTheme(newTheme);
    };

    // --- FUNCIONES DE RENDERIZADO ---

    const render = () => {
        renderProjects();
        renderTasks();
    };

    const renderProjects = () => {
        projectList.innerHTML = state.projects
            .filter(p => p.id !== 'inbox')
            .map(p => 
                `<li class="nav-item project-item" data-view="project-${p.id}">
                    <span class="project-color-dot"></span> ${p.name}
                 </li>`
            ).join('');
        
        // Añadir event listeners a los nuevos elementos de proyecto
        document.querySelectorAll('.project-item').forEach(item => {
            item.addEventListener('click', () => setView(item.dataset.view));
        });
    };

    const renderTasks = () => {
        let filteredTasks = [];
        const today = new Date().toISOString().split('T')[0];

        if (state.currentView === 'inbox') {
            viewTitle.textContent = 'Bandeja de Entrada';
            filteredTasks = state.tasks.filter(t => t.projectId === 'inbox');
        } else if (state.currentView === 'today') {
            viewTitle.textContent = 'Hoy';
            filteredTasks = state.tasks.filter(t => t.dueDate === today);
        } else if (state.currentView === 'upcoming') {
            viewTitle.textContent = 'Próximamente';
            filteredTasks = state.tasks.filter(t => t.dueDate > today).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
        } else if (state.currentView.startsWith('project-')) {
            const projectId = state.currentView.replace('project-', '');
            const project = state.projects.find(p => p.id === projectId);
            viewTitle.textContent = project ? project.name : 'Proyecto';
            filteredTasks = state.tasks.filter(t => t.projectId === projectId);
        }

        taskList.innerHTML = filteredTasks.map(task => {
            const project = getProjectName(task.projectId);
            return `
                <li class="task-item ${task.completed ? 'completed' : ''} p${task.priority}" data-task-id="${task.id}">
                    <div class="task-checkbox"></div>
                    <div class="task-content">
                        <div class="task-name">${task.name}</div>
                        <div class="task-meta">
                            ${task.dueDate ? `<span>📅 ${task.dueDate}</span>` : ''}
                            ${project && project !== 'Bandeja de Entrada' ? `<span class="task-project">#${project}</span>` : ''}
                        </div>
                    </div>
                </li>
            `;
        }).join('');

        // Añadir event listeners a las tareas
        document.querySelectorAll('.task-item').forEach(item => {
            const taskId = item.dataset.taskId;
            item.addEventListener('click', (e) => {
                if (e.target.classList.contains('task-checkbox')) {
                    toggleTaskCompletion(taskId);
                } else {
                    openTaskDetails(taskId);
                }
            });
        });
    };

    // --- INICIALIZACIÓN Y EVENT LISTENERS ---

    addTaskBtn.addEventListener('click', () => addTask(newTaskInput.value));
    newTaskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addTask(newTaskInput.value);
        }
    });

    addProjectBtn.addEventListener('click', addProject);

    navItems.forEach(item => {
        item.addEventListener('click', () => setView(item.dataset.view));
    });

    themeToggle.addEventListener('click', toggleTheme);

    // Listeners del modal
    closeModalBtn.addEventListener('click', closeTaskDetails);
    window.addEventListener('click', (e) => {
        if (e.target === taskDetailModal) {
            closeTaskDetails();
        }
    });
    saveTaskDetailsBtn.addEventListener('click', saveTaskDetails);
    deleteTaskBtn.addEventListener('click', deleteTask);

    // --- INICIO ---
    applyTheme(state.theme);
    setView('inbox'); // Vista inicial

    // --- REGISTRO DEL SERVICE WORKER ---
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/service-worker.js')
                .then(registration => {
                    console.log('ServiceWorker registration successful with scope: ', registration.scope);
                })
                .catch(err => {
                    console.log('ServiceWorker registration failed: ', err);
                });
        });
    }
});