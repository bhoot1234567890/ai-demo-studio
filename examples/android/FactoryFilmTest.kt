// Template for a host Android app. Match its namespace, theme, resources and view model.
package demo.floor

import android.app.Application
import android.view.LayoutInflater
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.widget.*
import android.view.ViewGroup
import androidx.appcompat.view.ContextThemeWrapper
import com.google.android.material.button.MaterialButton
import com.google.android.material.button.MaterialButtonToggleGroup
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [34], qualifiers = "en-rUS-w600dp-h1024dp-port-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class FactoryFilmTest {
 private fun snap(layout: Int, name: String, fill: View.() -> Unit) {
   val ctx = ContextThemeWrapper(RuntimeEnvironment.getApplication(),R.style.Theme_PisFloor)
   val frame=FrameLayout(ctx)
   val v=LayoutInflater.from(ctx).inflate(layout,frame,false)
   frame.addView(v)
   v.fill()
   val pw=1200
   val ph=2048
   frame.measure(View.MeasureSpec.makeMeasureSpec(pw,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(ph,View.MeasureSpec.EXACTLY))
   frame.layout(0,0,pw,ph)
   val bit=Bitmap.createBitmap(pw,ph,Bitmap.Config.ARGB_8888)
   val c=Canvas(bit)
   c.drawColor(ctx.getColor(R.color.pisSurfaceBase))
   frame.draw(c)
   val output = File("build/demo-frames").apply { mkdirs() }
   File(output, "$name.png").outputStream().use { bit.compress(Bitmap.CompressFormat.PNG,100,it) }
 }
 private fun View.write(id:Int,s:String) {
   val x=findViewById<TextView>(id)
   x.text=s
   x.visibility=View.VISIBLE
 }
 @Test fun hourly(){
  for(q in listOf(0,1,12,120))snap(R.layout.fragment_production_hourly,"hourly-"+q){
   write(R.id.hourly_pick_order,"AD-TS-2001-010")
   write(R.id.hourly_pick_line,"Line 1")
   write(R.id.hourly_pick_date,"Floor day: 2026-12-22")
   findViewById<MaterialButtonToggleGroup>(R.id.hourly_tabs).check(R.id.hourly_tab_line)
   val chips=findViewById<LinearLayout>(R.id.hourly_hour_chips)
   for(h in 8..19){
     val chip=MaterialButton(context,null,com.google.android.material.R.attr.materialButtonOutlinedStyle)
      chip.setTextColor(android.graphics.Color.rgb(22,65,104));chip.text=demo.floor.production.ProductionViewModel.hourLabel(h)
     chip.maxLines=1;chip.isAllCaps=false;chip.gravity=android.view.Gravity.CENTER;chip.setPaddingRelative(10,0,10,0);chip.isCheckable=true;chip.isChecked=h==9;chip.alpha=if(h==9)1f else .72f
     chip.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,24f)
     val lp=LinearLayout.LayoutParams(264,96)
     lp.marginEnd=resources.getDimensionPixelSize(R.dimen.space_6)
     chips.addView(chip,lp)
     chip.setTextColor(android.graphics.Color.rgb(4,45,78));chip.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,28f)
   }
   for(id in listOf(R.id.hourly_qty,R.id.hourly_wip,R.id.hourly_sheet_totals)) findViewById<TextView>(id).setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,30f)
   write(R.id.hourly_qty,resources.getString(R.string.production_hourly_qty_label,q))
   write(R.id.hourly_wip,resources.getString(R.string.production_hourly_wip_label,0))
   write(R.id.hourly_sheet_totals,resources.getString(R.string.production_hourly_totals,0,0))
  }
 }
 @Test fun inspect(){
  snap(R.layout.fragment_inspect_entry,"inspection"){
    write(R.id.entry_roll_serial,"ROLL 007")
    write(R.id.entry_roll_meta,"AD-TS-2001   ·   Navy   ·   Lot 24")
    write(R.id.gsm_actual,"180")
    write(R.id.width_start,"62")
    write(R.id.width_middle,"62")
    write(R.id.width_end,"62")
    write(R.id.text_avg_width,"Average width   62 in")
    write(R.id.text_gsm_deviation,"GSM   180")
    findViewById<com.google.android.material.chip.ChipGroup>(R.id.setup_condition_group).check(R.id.setup_cond_ok)
  }
 }
 @Test fun weigh(){
  snap(R.layout.fragment_weigh_form,"weigh"){
    write(R.id.hero_fpo_no,"FPO-041")
    write(R.id.hero_buyer_name,"Demo Buyer")
    write(R.id.hero_article_no,"AD-TS-2001")
    write(R.id.hero_order_no,"AD-TS-2001-010")
    write(R.id.hero_color_pill,"Navy")
    write(R.id.hero_gsm_pill,"180 GSM")
    write(R.id.hero_supplier_name,"Sample Mill")
    write(R.id.hero_serial,"ROLL 007")
    write(R.id.hero_short_id,"007")
    write(R.id.hero_party_roll,"R-007")
    write(R.id.hero_lot_no,"Lot 24")
    write(R.id.text_declared_qty,"Declared   20.0 kg")
    write(R.id.kg_display,"20.0 kg")
    write(R.id.variance_badge,"0.0%")
    write(R.id.kpi_variance_kg,"0.0 kg")
    write(R.id.kpi_variance_pct,"0.0%")
  }
 }
}
