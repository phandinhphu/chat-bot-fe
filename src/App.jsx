import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from './store/AuthProvider';
import { AppRouter } from './routes/AppRouter';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <TooltipProvider>
        <AppRouter />
      </TooltipProvider>
    </AuthProvider>
  );
}

export default App;
