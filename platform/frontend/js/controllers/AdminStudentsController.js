/**
 * Admin Student Management Controller
 */

app.controller('AdminStudentsController', ['$scope', 'adminService', function($scope, adminService) {
  $scope.loading = true;
  $scope.students = [];
  $scope.searchQuery = '';

  $scope.loadStudents = function() {
    $scope.loading = true;
    adminService.getStudents($scope.searchQuery)
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.students = res.data.data.students || [];
        }
      })
      .catch(function(err) {
        console.error('Failed to load students:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.onSearch = function() {
    $scope.loadStudents();
  };

  $scope.loadStudents();
}]);
