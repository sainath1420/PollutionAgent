"""Route Fusion Agent - Compares and ranks routes based on pollution exposure."""
from typing import List
from models import Route, RouteComparison, ReasoningResult


class RouteFusionAgent:
    """Agent responsible for comparing and ranking routes."""
    
    def compare_routes(self, routes: List[Route]) -> RouteComparison:
        """
        Compare multiple routes and recommend the best one.
        
        Args:
            routes: List of routes to compare
            
        Returns:
            RouteComparison with recommended route
        """
        if not routes:
            raise ValueError("No routes to compare")
        
        # Rank routes by pollution exposure score (lower is better)
        sorted_routes = sorted(routes, key=lambda r: r.pollution_exposure_score)
        recommended_route = sorted_routes[0]
        
        # Generate comparison summary
        comparison_summary = self._generate_comparison_summary(routes, recommended_route)
        
        return RouteComparison(
            routes=routes,
            recommended_route_id=recommended_route.route_id,
            comparison_summary=comparison_summary
        )
    
    def _generate_comparison_summary(self, routes: List[Route], recommended: Route) -> str:
        """Generate a summary comparing all routes."""
        if len(routes) == 1:
            return f"Single route analyzed. Pollution exposure score: {recommended.pollution_exposure_score:.1f}/100"
        
        summary_parts = [f"Analyzed {len(routes)} routes. "]
        
        # Compare recommended vs others
        for route in routes:
            if route.route_id == recommended.route_id:
                continue
            
            time_diff = (route.total_duration_seconds - recommended.total_duration_seconds) / 60  # minutes
            exposure_diff = route.pollution_exposure_score - recommended.pollution_exposure_score
            
            if exposure_diff > 10:
                summary_parts.append(
                    f"Route {route.route_id} has {exposure_diff:.1f} points higher pollution exposure"
                )
                if time_diff > 0:
                    summary_parts.append(f" but is {time_diff:.1f} minutes faster")
                elif time_diff < 0:
                    summary_parts.append(f" and is {abs(time_diff):.1f} minutes slower")
        
        summary_parts.append(
            f"\nRecommended: {recommended.route_id} "
            f"(Exposure: {recommended.pollution_exposure_score:.1f}/100, "
            f"Health: {recommended.health_rating})"
        )
        
        return " ".join(summary_parts)

