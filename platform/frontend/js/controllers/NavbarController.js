/**
 * Top Navbar Controller
 */

app.controller('NavbarController', ['$scope', '$location', 'authService', function($scope, $location, authService) {
  $scope.isActive = function(path) {
    if (path === '/' && $location.path() === '/') {
      return true;
    }
    if (path !== '/' && $location.path().indexOf(path) === 0) {
      return true;
    }
    return false;
  };
}]);
