//Константы
const API_URL = 'https://tasks-service-maks1394.amvera.io';
const BASE_REQUEST_CONFIG: RequestInit = {
  headers: {
    'Content-Type': 'application/json',
  },
};

//Тип для задачи
interface Task {
  id?: number;
  name?: string;
  info?: string;
  isImportant?: boolean;
  isCompleted?: boolean;
}

//Тип для фильтров
type Filter = Omit<Task, 'id' | 'info'>;

//Тип для новой задачи
type CreateTask = Omit<Task, 'id'> & {
  name: string;
};

//Тип для обновленной задачи
type UpdateTask = Task & {
  id: number;
};

//Тип для ошибки сервера
class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'Ошибка сервера';
    this.status = status;
  }
}

//Базовый класс запросов к серверу
class BaseRequestAgent {
  constructor(private _api_url: string) {}

  protected fetchRequest = async <RequestDataType>(url: string, config: RequestInit = {}): Promise<RequestDataType> => {
    const response = await fetch(`${this._api_url}${url}`, {
      ...BASE_REQUEST_CONFIG,
      ...config,
    });

    try {
      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data?.error || response.statusText || 'Неизвестная ошибка';
        throw new ApiError(errorMessage, response.status);
      }

      return data;
    } catch (error) {
      if (error instanceof ApiError) throw error;

      throw new ApiError('Не удалось прочитать ответ сервера', response.status);
    }
  };
}

//Реализцаия базового класса
class TaskRequestAgent extends BaseRequestAgent {
  constructor() {
    super(API_URL);
  }

  //Получение всех задач
  getAllTasks = async (filters: Filter = {}): Promise<Task[]> => {
    const params = new URLSearchParams();
    if (filters && typeof filters === 'object') {
      const { name, isImportant, isCompleted } = filters;
      if (name) params.set('name_like', name);
      if (typeof isImportant === 'boolean') params.set('isImportant', String(isImportant));
      if (typeof isCompleted === 'boolean') params.set('isCompleted', String(isCompleted));
    }
    const query = params.toString();
    const tasks = await this.fetchRequest<Task[]>(`/tasks?${query}`);
    return tasks;
  };

  //Получение одной задачи
  getOneTask = async (taskId: number): Promise<Task> => {
    const task = await this.fetchRequest<Task>(`/tasks/${taskId}`);
    return task;
  };

  //Создание задачи
  createTask = async (newTask: CreateTask): Promise<Task> => {
    const task = await this.fetchRequest<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify(newTask),
    });
    return task;
  };

  //Обновление задачи
  updateTask = async (updatedTask: UpdateTask): Promise<Task> => {
    const task = await this.fetchRequest<Task>(`/tasks/${updatedTask.id}`, {
      method: 'PATCH',
      body: JSON.stringify(updatedTask),
    });
    return task;
  };

  //Удаление задачи
  deleteTask = async (taskId: number): Promise<Task> => {
    const task = await this.fetchRequest<Task>(`/tasks/${taskId}`, {
      method: 'DELETE',
    });
    return task;
  };
}

//Тесты
async function main() {
  try {
    //Создание
    const taskManager = new TaskRequestAgent();
    const newTask = await taskManager.createTask({
      name: 'Тестовая задача',
      info: 'Проверка',
    });
    console.log('Создана:', newTask);

    if (!newTask.id) {
      throw new Error('Сервер не вернул ID задачи');
    }

    const id = newTask.id;

    //Получение
    const task = await taskManager.getOneTask(id);
    console.log('Получена:', task);

    //Обновление
    const updatedTask = await taskManager.updateTask({
      id,
      name: 'Обновлено!',
      isCompleted: true,
    });
    console.log('Обновлена:', updatedTask);

    //Удаление
    const deletedTask = await taskManager.deleteTask(id);
    console.log('Удалена:', deletedTask);

    //Все задачи
    const tasks = await taskManager.getAllTasks();
    console.log(tasks);

    //Все задачт с фтльтрами
    const filter = {
      isImportant: true,
    };

    const tasksWithFilter = await taskManager.getAllTasks(filter);
    console.log(tasksWithFilter);
  } catch (error) {
    if (error instanceof ApiError) {
      console.error(`Ошибка ${error.status}: ${error.message}`);
    } else {
      console.error('Ошибка:', error);
    }
  }
}

main();
