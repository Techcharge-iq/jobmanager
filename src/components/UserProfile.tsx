import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getUserProfile } from '@/data/profiles';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LogOut, User } from 'lucide-react';

interface UserProfile {
  full_name: string | null;
  role: string;
  email: string;
  department: string | null;
  branch: string | null;
}

export function UserProfile() {
  const { user, signOut } = useAuth();
  const userId = user?.id;
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !user) {
      setLoading(false);
      setProfile(null);
      return;
    }

    let active = true;

    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const data = await getUserProfile(userId);

        if (!active) return;
        if (data) {
          setProfile(data);
        } else {
          setProfile({
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
            role: 'employee',
            email: user.email || '',
            department: null,
            branch: null
          });
        }
      } catch (err) {
        if (!active) return;
        console.error('Unexpected error:', err);
        setProfile({
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          role: 'employee',
          email: user.email || '',
          department: null,
          branch: null
        });
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchProfile();

    return () => {
      active = false;
    };
  }, [userId]);

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'border-rose-200 bg-rose-100 text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-300';
      case 'manager': return 'border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300';
      case 'designer': return 'border-purple-200 bg-purple-100 text-purple-800 dark:border-purple-400/30 dark:bg-purple-500/15 dark:text-purple-300';
      case 'salesman': return 'border-green-200 bg-green-100 text-green-800 dark:border-green-400/30 dark:bg-green-500/15 dark:text-green-300';
      default: return 'border-border bg-muted text-foreground';
    }
  };

  if (loading) {
    return (
      <Card className="workspace-page mx-auto w-full max-w-2xl">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center">
            <div className="text-sm text-gray-600">Loading profile...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error && !profile) {
    return (
      <Card className="workspace-page mx-auto w-full max-w-2xl">
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()} variant="outline" size="sm">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!profile) {
    return (
      <Card className="workspace-page mx-auto w-full max-w-2xl">
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-4">No profile found</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="workspace-page mx-auto w-full max-w-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <User className="w-5 h-5" />
          Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">Name</p>
          <p className="font-medium">{profile.full_name || 'Not set'}</p>
        </div>
        
        <div>
          <p className="text-sm text-muted-foreground">Email</p>
          <p className="font-medium">{profile.email}</p>
        </div>
        
        <div>
          <p className="text-sm text-muted-foreground">Role</p>
          <Badge className={getRoleColor(profile.role)}>
            {profile.role}
          </Badge>
        </div>
        
        {profile.department && (
          <div>
            <p className="text-sm text-muted-foreground">Department</p>
            <p className="font-medium">{profile.department}</p>
          </div>
        )}
        
        {profile.branch && (
          <div>
            <p className="text-sm text-muted-foreground">Branch</p>
            <p className="font-medium">{profile.branch}</p>
          </div>
        )}
        
        <Button
          onClick={signOut}
          variant="outline"
          className="mt-4 min-h-11 w-full hover:bg-red-50 hover:text-red-700 hover:border-red-200"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </CardContent>
    </Card>
  );
}