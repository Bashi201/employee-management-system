import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout.jsx';

function RoutePlaceholder({ title, description }) {
  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{description}</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="alert alert-info">
            Foundation layout and API client are ready. This view will be implemented in the upcoming UI phases.
          </div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/employees" replace />} />
        <Route element={<DashboardLayout />}>
          <Route
            path="/employees"
            element={
              <RoutePlaceholder
                title="Employee Directory"
                description="Search, filter, and browse employee records across departments."
              />
            }
          />
          <Route
            path="/employees/new"
            element={
              <RoutePlaceholder
                title="Add Employee"
                description="Create a new employee profile and assign a department."
              />
            }
          />
          <Route
            path="/employees/:id"
            element={
              <RoutePlaceholder
                title="Employee Profile"
                description="View employee details and employment status."
              />
            }
          />
          <Route
            path="/employees/:id/edit"
            element={
              <RoutePlaceholder
                title="Edit Employee"
                description="Update employee information, department, or job title."
              />
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/employees" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
