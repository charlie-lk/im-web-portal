/**
 * Student Dashboard Controller
 */

app.controller('StudentDashboardController', ['$scope', 'watchService', 'courseService', function($scope, watchService, courseService) {
  $scope.loading = true;
  $scope.continueWatching = [];
  $scope.stats = { started: 0, completed: 0 };
  $scope.latestCourses = [];

  $scope.loadDashboardData = function() {
    $scope.loading = true;
    watchService.getStudentDashboard()
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.continueWatching = res.data.data.continueWatching || [];
          $scope.stats = res.data.data.stats || { started: 0, completed: 0 };
          $scope.latestCourses = res.data.data.latestCourses || [];
        }
      })
      .catch(function(err) {
        console.error('Failed to load student dashboard:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.calculatePercentage = function(lastPos, duration) {
    if (!duration || duration <= 0) return 0;
    var pct = Math.round((lastPos / duration) * 100);
    return Math.min(100, Math.max(0, pct));
  };

  $scope.formatDuration = function(seconds) {
    if (!seconds) return '00:00';
    var mins = Math.floor(seconds / 60);
    var secs = seconds % 60;
    return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
  };

  $scope.loadDashboardData();
}]);
