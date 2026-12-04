/**
 * Admin Dashboard Controller
 */

app.controller('AdminDashboardController', ['$scope', 'adminService', function($scope, adminService) {
  $scope.loading = true;
  $scope.stats = {
    totalStudents: 0,
    totalCourses: 0,
    totalLessons: 0,
    totalVideos: 0
  };
  $scope.recentStudents = [];
  $scope.recentCourses = [];

  $scope.loadDashboard = function() {
    $scope.loading = true;
    adminService.getDashboardStats()
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.stats = res.data.data.stats || {};
          $scope.recentStudents = res.data.data.recentStudents || [];
          $scope.recentCourses = res.data.data.recentCourses || [];
        }
      })
      .catch(function(err) {
        console.error('Failed to load admin stats:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.loadDashboard();
}]);
