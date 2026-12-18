import { useLocation } from 'react-router-dom';

// Panel links that keep the directory's search, filters, sort and page in the URL
export default function useEmployeeLinks() {
  const { search } = useLocation();
  return {
    list: `/employees${search}`,
    create: `/employees/new${search}`,
    view: (id) => `/employees/${id}${search}`,
    edit: (id) => `/employees/${id}/edit${search}`,
  };
}
